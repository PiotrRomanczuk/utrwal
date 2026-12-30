"use server";

import { revalidatePath } from "next/cache";
import { and, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db/client";
import { attempts, exercises, itemProgress, items, lessons, tasks } from "@/db/schema";
import { getStudentByToken } from "@/db/queries/student";
import { isDemoToken } from "@/lib/demo";
import { scheduleAfterAnswer, type AnswerOutcome } from "@/lib/leitner";
import { recordEvent } from "@/features/events/record";
import { GAME_SLUGS } from "@/features/games/catalog";

const attemptInput = z.object({
  game: z.enum(GAME_SLUGS),
  itemId: z.uuid().optional(),
  exerciseId: z.uuid().optional(),
  isCorrect: z.boolean(),
  answer: z.string().max(300).optional(),
  usedHint: z.boolean().optional(),
});

export type AttemptInput = z.infer<typeof attemptInput>;

async function ownsItem(studentId: string, itemId: string): Promise<boolean> {
  const [item] = await db.select({ studentId: items.studentId }).from(items).where(eq(items.id, itemId));
  // Shared-deck items (no student) are open to everyone.
  return Boolean(item) && (item.studentId === null || item.studentId === studentId);
}

async function ownsExercise(studentId: string, exerciseId: string): Promise<boolean> {
  const [row] = await db
    .select({ id: exercises.id })
    .from(exercises)
    .innerJoin(lessons, eq(exercises.lessonId, lessons.id))
    .where(and(eq(exercises.id, exerciseId), eq(lessons.studentId, studentId)));
  return Boolean(row);
}

async function updateProgress(studentId: string, itemId: string, outcome: AnswerOutcome) {
  const [current] = await db
    .select({ box: itemProgress.box })
    .from(itemProgress)
    .where(and(eq(itemProgress.studentId, studentId), eq(itemProgress.itemId, itemId)));
  const { box, dueAt } = scheduleAfterAnswer(current?.box ?? 1, outcome, new Date());
  const correctInc = outcome.isCorrect ? 1 : 0;
  await db
    .insert(itemProgress)
    .values({ studentId, itemId, box, dueAt, correctCount: correctInc, wrongCount: 1 - correctInc })
    .onConflictDoUpdate({
      target: [itemProgress.studentId, itemProgress.itemId],
      set: {
        box,
        dueAt,
        correctCount: sql`${itemProgress.correctCount} + ${correctInc}`,
        wrongCount: sql`${itemProgress.wrongCount} + ${1 - correctInc}`,
      },
    });
}

/** Called after every answer; the student's secret token is the only credential. */
export async function recordAttempt(token: string, input: AttemptInput): Promise<{ isRecorded: boolean }> {
  if (isDemoToken(token)) return { isRecorded: false };
  const student = await getStudentByToken(token);
  const parsed = attemptInput.safeParse(input);
  if (!student || !parsed.success) return { isRecorded: false };
  const { itemId, exerciseId, ...rest } = parsed.data;

  if (itemId && (await ownsItem(student.id, itemId))) {
    await db.insert(attempts).values({ ...rest, itemId, studentId: student.id });
    await updateProgress(student.id, itemId, rest);
    return { isRecorded: true };
  }
  if (exerciseId && (await ownsExercise(student.id, exerciseId))) {
    await db.insert(attempts).values({ ...rest, exerciseId, studentId: student.id });
    return { isRecorded: true };
  }
  return { isRecorded: false };
}

export async function toggleTask(token: string, taskId: string, isDone: boolean): Promise<void> {
  if (isDemoToken(token)) return;
  const student = await getStudentByToken(token);
  if (!student || !z.uuid().safeParse(taskId).success) return;
  const owned = db
    .select({ id: lessons.id })
    .from(lessons)
    .where(and(eq(lessons.studentId, student.id), eq(lessons.isPublished, true)));
  const [updated] = await db
    .update(tasks)
    .set({ doneAt: isDone ? new Date() : null })
    .where(and(eq(tasks.id, taskId), inArray(tasks.lessonId, owned)))
    .returning({ lessonId: tasks.lessonId });
  if (updated) await recordEvent({ actor: "student", name: "task_toggled", studentId: student.id, lessonId: updated.lessonId, props: { isDone } });
  revalidatePath(`/u/${token}`);
}
