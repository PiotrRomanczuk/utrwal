import "server-only";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db/client";
import { tasks } from "@/db/schema";
import { recordEvent } from "@/features/events/record";
import type { GameSlug } from "@/features/games/catalog";

type FinishedRound = { studentId: string; lessonId: string; game: GameSlug };

/**
 * A finished round of a game on one lesson ticks that lesson's open tasks tied to the game.
 * The caller has already checked that the lesson is the student's and is published.
 * No revalidatePath on purpose: this runs on round_finished while the game page is open, and revalidating
 * refetches that page, rebuilds a random round and remounts the game over its summary. Student pages are
 * fully dynamic (no cache), so the next navigation reads fresh tasks anyway.
 */
export async function completeGameTasks({ studentId, lessonId, game }: FinishedRound): Promise<number> {
  const done = await db
    .update(tasks)
    .set({ doneAt: new Date() })
    .where(and(eq(tasks.lessonId, lessonId), eq(tasks.game, game), isNull(tasks.doneAt)))
    .returning({ id: tasks.id });
  if (done.length === 0) return 0;
  await recordEvent({ actor: "student", name: "task_toggled", studentId, lessonId, props: { isDone: true, via: "game" } });
  return done.length;
}
