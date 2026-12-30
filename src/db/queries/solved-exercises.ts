import "server-only";
import { and, eq, isNotNull } from "drizzle-orm";
import { db } from "@/db/client";
import { attempts } from "@/db/schema";
import { solvedIdsFrom } from "@/features/games/logic/solved";

/** Exercises the student has answered correctly in "Luki" at least once without the hint. */
export async function getSolvedExerciseIds(studentId: string): Promise<Set<string>> {
  const rows = await db
    .selectDistinct({ exerciseId: attempts.exerciseId, game: attempts.game })
    .from(attempts)
    .where(and(eq(attempts.studentId, studentId), eq(attempts.isCorrect, true), eq(attempts.usedHint, false), isNotNull(attempts.exerciseId)));
  return solvedIdsFrom(rows);
}
