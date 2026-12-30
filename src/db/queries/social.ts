import "server-only";
import { asc, desc } from "drizzle-orm";
import { db } from "@/db/client";
import { socialPosts } from "@/db/schema";

/** The whole social queue, soonest first; it stays small (a few posts a week). */
export async function listSocialPosts() {
  return db.select().from(socialPosts).orderBy(asc(socialPosts.scheduledAt), desc(socialPosts.createdAt));
}
