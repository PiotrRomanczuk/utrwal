import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { lessons } from "@/db/schema";
import { programSteps } from "@/db/schema-program";

export type ProgramStep = {
  id: string;
  position: number;
  title: string;
  grammar: string;
  theme: string;
  output: string;
  notes: string;
  doneAt: Date | null;
  lesson: { id: string; lessonDate: string; title: string } | null;
};

/** Teacher-only: the student's programme in order, with the lesson that covered each step. */
export async function listProgramSteps(studentId: string): Promise<ProgramStep[]> {
  const rows = await db
    .select({
      id: programSteps.id,
      position: programSteps.position,
      title: programSteps.title,
      grammar: programSteps.grammar,
      theme: programSteps.theme,
      output: programSteps.output,
      notes: programSteps.notes,
      doneAt: programSteps.doneAt,
      lessonId: lessons.id,
      lessonDate: lessons.lessonDate,
      lessonTitle: lessons.title,
    })
    .from(programSteps)
    .leftJoin(lessons, eq(programSteps.lessonId, lessons.id))
    .where(eq(programSteps.studentId, studentId))
    .orderBy(asc(programSteps.position));
  return rows.map(({ lessonId, lessonDate, lessonTitle, ...step }) => ({
    ...step,
    lesson: lessonId && lessonDate ? { id: lessonId, lessonDate, title: lessonTitle ?? "" } : null,
  }));
}
