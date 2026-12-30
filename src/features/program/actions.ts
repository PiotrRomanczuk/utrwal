"use server";

import { revalidatePath } from "next/cache";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db/client";
import { lessons } from "@/db/schema";
import { programSteps } from "@/db/schema-program";
import { requireTeacher } from "@/lib/session";
import { programStepInput } from "./program-schema";

export type StepFormState = { error: string | null; savedAt: number | null };

const lessonChoice = z
  .string()
  .trim()
  .transform((value) => (value === "" ? null : value))
  .pipe(z.uuid().nullable());

const stepForm = programStepInput.extend({ lessonId: lessonChoice.optional() });

/** A linked lesson must belong to the same student. */
async function ownLesson(studentId: string, lessonId: string | null | undefined): Promise<boolean> {
  if (!lessonId) return true;
  const [lesson] = await db
    .select({ id: lessons.id })
    .from(lessons)
    .where(and(eq(lessons.id, lessonId), eq(lessons.studentId, studentId)));
  return Boolean(lesson);
}

function done(studentId: string): StepFormState {
  revalidatePath(`/teacher/students/${studentId}`);
  return { error: null, savedAt: Date.now() };
}

/** Appends a step at the end of the programme. */
export async function addProgramStep(studentId: string, _state: StepFormState, formData: FormData): Promise<StepFormState> {
  await requireTeacher();
  const parsed = stepForm.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message, savedAt: null };
  if (!(await ownLesson(studentId, parsed.data.lessonId))) return { error: "To nie jest lekcja tego ucznia.", savedAt: null };
  const [{ last }] = await db
    .select({ last: sql<number>`coalesce(max(${programSteps.position}), 0)::int` })
    .from(programSteps)
    .where(eq(programSteps.studentId, studentId));
  await db.insert(programSteps).values({ ...parsed.data, studentId, position: last + 1 });
  return done(studentId);
}

export async function updateProgramStep(
  stepId: string,
  studentId: string,
  _state: StepFormState,
  formData: FormData,
): Promise<StepFormState> {
  await requireTeacher();
  const parsed = stepForm.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message, savedAt: null };
  if (!(await ownLesson(studentId, parsed.data.lessonId))) return { error: "To nie jest lekcja tego ucznia.", savedAt: null };
  await db
    .update(programSteps)
    .set(parsed.data)
    .where(and(eq(programSteps.id, stepId), eq(programSteps.studentId, studentId)));
  return done(studentId);
}

/** Ticks a step as covered (or reopens it). */
export async function setProgramStepDone(stepId: string, studentId: string, isDone: boolean): Promise<void> {
  await requireTeacher();
  await db
    .update(programSteps)
    .set({ doneAt: isDone ? new Date() : null })
    .where(and(eq(programSteps.id, stepId), eq(programSteps.studentId, studentId)));
  revalidatePath(`/teacher/students/${studentId}`);
}
