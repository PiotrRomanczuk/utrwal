"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { lessons } from "@/db/schema";
import { todayIso } from "@/lib/dates";
import { recordEvent } from "@/features/events/record";
import { requireTeacher } from "@/lib/session";
import { lessonDraft, type LessonDraft } from "./lesson-schema";
import { saveLessonDraft } from "./save-lesson";

export type SaveResult = { isSaved: true; savedAt: string } | { isSaved: false; error: string };

export async function createLesson(studentId: string): Promise<void> {
  await requireTeacher();
  const [lesson] = await db
    .insert(lessons)
    .values({ studentId, lessonDate: todayIso() })
    .returning({ id: lessons.id });
  redirect(`/teacher/lessons/${lesson.id}`);
}

export async function saveLesson(lessonId: string, draft: LessonDraft): Promise<SaveResult> {
  await requireTeacher();
  const parsed = lessonDraft.safeParse(draft);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { isSaved: false, error: `${issue.path.join(".")}: ${issue.message}` };
  }
  const found = await saveLessonDraft(db, lessonId, parsed.data);
  if (!found) return { isSaved: false, error: "Ta lekcja już nie istnieje." };
  revalidatePath(`/teacher/lessons/${lessonId}`);
  return { isSaved: true, savedAt: new Date().toISOString() };
}

export async function setLessonPublished(lessonId: string, isPublished: boolean): Promise<void> {
  await requireTeacher();
  const [lesson] = await db
    .update(lessons)
    .set({ isPublished, updatedAt: new Date() })
    .where(eq(lessons.id, lessonId))
    .returning({ studentId: lessons.studentId });
  if (lesson) {
    const name = isPublished ? "lesson_published" : "lesson_unpublished";
    await recordEvent({ actor: "teacher", name, studentId: lesson.studentId, lessonId });
  }
  revalidatePath(`/teacher/lessons/${lessonId}`);
}

export async function deleteLesson(lessonId: string, studentId: string): Promise<void> {
  await requireTeacher();
  await db.delete(lessons).where(eq(lessons.id, lessonId));
  redirect(`/teacher/students/${studentId}`);
}
