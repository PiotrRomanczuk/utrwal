"use server";

import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db/client";
import { socialPosts, students } from "@/db/schema";
import { requireTeacher } from "@/lib/session";
import { postInput } from "./post-schema";
import { checkPrivacy } from "./privacy";
import { fromWarsawLocal } from "./schedule";

export type ActionResult = { error: string | null };

const id = z.uuid();
const localDateTime = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
const done = (): ActionResult => {
  revalidatePath("/teacher/social");
  return { error: null };
};

async function postIn(postId: string, statuses: Array<"draft" | "approved" | "published" | "rejected" | "failed">) {
  if (!id.safeParse(postId).success) return null;
  const [post] = await db.select().from(socialPosts).where(and(eq(socialPosts.id, postId), inArray(socialPosts.status, statuses)));
  return post ?? null;
}

/** Approval is the only way a post reaches the publisher; the privacy check runs once more here. */
export async function approvePost(postId: string, when: string): Promise<ActionResult> {
  await requireTeacher();
  const post = await postIn(postId, ["draft", "failed"]);
  if (!post || !localDateTime.safeParse(when).success) return { error: "Nie można zaakceptować tego posta." };
  const parsed = postInput.safeParse(post);
  if (!parsed.success) return { error: "Post nie pasuje do schematu." };
  const names = (await db.select({ firstName: students.firstName }).from(students)).map((row) => row.firstName);
  const { errors } = checkPrivacy({ ...parsed.data, captionShort: post.captionShort, production: post.production }, names);
  if (errors.length) return { error: `Prywatność: ${errors[0]}` };
  await db.update(socialPosts).set({ status: "approved", scheduledAt: fromWarsawLocal(when), error: null, updatedAt: new Date() }).where(eq(socialPosts.id, postId));
  return done();
}

export async function setPostStatus(postId: string, status: "draft" | "rejected"): Promise<ActionResult> {
  await requireTeacher();
  const from = status === "draft" ? (["approved", "failed", "rejected"] as const) : (["draft", "failed"] as const);
  const post = await postIn(postId, [...from]);
  if (!post) return { error: "Nie można zmienić statusu." };
  await db.update(socialPosts).set({ status, scheduledAt: null, updatedAt: new Date() }).where(eq(socialPosts.id, postId));
  return done();
}

export async function updateCaption(postId: string, caption: string, hashtagsText: string): Promise<ActionResult> {
  await requireTeacher();
  const post = await postIn(postId, ["draft"]);
  if (!post) return { error: "Edytować można tylko szkic." };
  const hashtags = hashtagsText.split(/\s+/).filter(Boolean);
  const parsed = postInput.safeParse({ ...post, caption, hashtags });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Błędny opis." };
  await db.update(socialPosts).set({ caption: parsed.data.caption, hashtags: parsed.data.hashtags, updatedAt: new Date() }).where(eq(socialPosts.id, postId));
  return done();
}

export async function deletePost(postId: string): Promise<ActionResult> {
  await requireTeacher();
  const post = await postIn(postId, ["draft", "rejected"]);
  if (!post) return { error: "Usunąć można tylko szkic albo odrzucony post." };
  await db.delete(socialPosts).where(eq(socialPosts.id, postId));
  return done();
}

/** Reels, TikTok and Facebook go out by hand; the teacher marks the post as published afterwards. */
export async function markPublished(postId: string): Promise<ActionResult> {
  await requireTeacher();
  const post = await postIn(postId, ["approved", "failed"]);
  if (!post) return { error: "Oznaczyć można tylko zaplanowany post." };
  await db.update(socialPosts).set({ status: "published", publishedAt: new Date(), error: null, updatedAt: new Date() }).where(eq(socialPosts.id, postId));
  return done();
}

/** Reel production step set by hand: a voice-over reel is recorded, a checked video is ready. */
export async function setVideoStatus(postId: string, status: "todo" | "recorded" | "rendered" | "ready"): Promise<ActionResult> {
  await requireTeacher();
  const post = await postIn(postId, ["draft", "approved", "failed"]);
  if (!post || post.format !== "reel" || !["todo", "recorded", "rendered", "ready"].includes(status)) return { error: "Nie można zmienić statusu wideo." };
  await db.update(socialPosts).set({ videoStatus: status, updatedAt: new Date() }).where(eq(socialPosts.id, postId));
  return done();
}
