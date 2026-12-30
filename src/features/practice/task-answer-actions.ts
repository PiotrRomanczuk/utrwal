"use server";

import { revalidatePath } from "next/cache";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { db } from "@/db/client";
import { lessons, tasks } from "@/db/schema";
import { getStudentByToken } from "@/db/queries/student";
import { isDemoToken } from "@/lib/demo";
import { recordEvent } from "@/features/events/record";
import { parseAnswer } from "./task-answer";

export type AnswerResult = { isSaved: boolean };

/** Saves the written answer to a task without a game and ticks the task; the student's token is the credential. */
export async function submitTaskAnswer(token: string, taskId: string, text: string): Promise<AnswerResult> {
  if (isDemoToken(token)) return { isSaved: false };
  const student = await getStudentByToken(token);
  const input = parseAnswer(taskId, text);
  if (!student || !input) return { isSaved: false };
  const owned = db
    .select({ id: lessons.id })
    .from(lessons)
    .where(and(eq(lessons.studentId, student.id), eq(lessons.isPublished, true)));
  const now = new Date();
  const [updated] = await db
    .update(tasks)
    .set({ answerText: input.text, answeredAt: now, doneAt: now })
    // Game tasks are answered by playing, not by writing.
    .where(and(eq(tasks.id, input.taskId), isNull(tasks.game), inArray(tasks.lessonId, owned)))
    .returning({ lessonId: tasks.lessonId });
  if (!updated) return { isSaved: false };
  await recordEvent({ actor: "student", name: "task_toggled", studentId: student.id, lessonId: updated.lessonId, props: { isDone: true, via: "answer" } });
  revalidatePath(`/u/${token}`, "layout");
  return { isSaved: true };
}
