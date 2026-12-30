"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { upsertStudentLevels } from "@/db/queries/levels";
import { getStudentByToken } from "@/db/queries/student";
import { recordEvent } from "@/features/events/record";
import { countEvent } from "@/features/stats/count";
import { isDemoToken } from "@/lib/demo";
import { publicStage, stageOf, type PublicQuestion } from "./bank";
import { isPlacementLevel, nextLevel } from "./levels";
import { gradePlacement, isRight, isStagePassed, type PlacementResult } from "./scoring";

const answers = z.array(z.object({ id: z.string().max(10), answer: z.string().max(100) })).max(15);

export type StageVerdict = { next: PublicQuestion[] | null };
export type PlacementOutcome = PlacementResult & { isSaved: boolean };

/** Grades one level on the server (the browser never sees the answers) and hands out the next one. */
export async function checkStage(level: string, input: z.input<typeof answers>): Promise<StageVerdict | null> {
  const parsed = answers.safeParse(input);
  if (!parsed.success || !isPlacementLevel(level)) return null;
  const given = new Map(parsed.data.map(({ id, answer }) => [id, answer]));
  const correct = stageOf(level).filter((entry) => isRight(entry, given.get(entry.id) ?? "")).length;
  const upcoming = nextLevel(level);
  return { next: isStagePassed(correct) && upcoming ? publicStage(upcoming) : null };
}

/**
 * Regrades everything from the raw answers. With a student's secret link the level becomes their
 * grammar and vocabulary level (a beginner is stored as A1); the teacher can change either later.
 * The public page passes no token and nothing is saved; the demo account never writes.
 */
export async function finishPlacement(token: string | null, input: z.input<typeof answers>): Promise<PlacementOutcome | null> {
  const parsed = answers.safeParse(input);
  if (!parsed.success) return null;
  const result = gradePlacement(parsed.data);
  const student = token && !isDemoToken(token) ? await getStudentByToken(token) : null;
  if (!student) {
    // Only the public page feeds the anonymous stats; students and the demo are not visitors.
    if (token === null) await countEvent("test_finish", result.level ?? "start");
    return { ...result, isSaved: false };
  }
  const level = result.level ?? "A1";
  await upsertStudentLevels(student.id, [
    { skill: "grammar", level },
    { skill: "vocabulary", level },
  ]);
  await recordEvent({ actor: "student", name: "placement_finished", studentId: student.id, props: { level, correct: result.correct, answered: result.answered } });
  revalidatePath(`/teacher/students/${student.id}`);
  return { ...result, isSaved: true };
}
