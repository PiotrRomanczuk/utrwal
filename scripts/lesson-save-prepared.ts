import { readFileSync } from "node:fs";
import { config } from "dotenv";
import { and, asc, eq, isNull } from "drizzle-orm";

config({ path: ".env.local", quiet: true });

/**
 * Usage: npm run lesson:save-prepared -- <imię> <lesson.json> <report.json>
 * Saves a `lesson:prepare` result as an unpublished draft with its plan, rationale and readiness report,
 * links it to the next programme step and prints `/teacher/lessons/<id>`. Never publishes.
 */
async function main() {
  const [firstName, lessonFile, reportFile] = process.argv.slice(2);
  if (!firstName || !lessonFile || !reportFile) throw new Error("Usage: npm run lesson:save-prepared -- <imię> <lesson.json> <report.json>");

  const { db, pool } = await import("../src/db/client");
  const { events, students } = await import("../src/db/schema");
  const { programSteps } = await import("../src/db/schema-program");
  const { importToDraft, lessonImport } = await import("../src/features/lessons/lesson-schema");
  const { createLessonFromDraft, saveLessonPrep } = await import("../src/features/lessons/save-lesson");
  const { toDbReport } = await import("../src/features/lessons/prepare/report");

  const lesson = lessonImport.parse(JSON.parse(readFileSync(lessonFile, "utf8")));
  const raw = JSON.parse(readFileSync(reportFile, "utf8")) as { status?: string };
  const status = raw.status === "ready" ? "ready" : "failed";
  const [student] = await db.select({ id: students.id }).from(students).where(and(eq(students.firstName, firstName), eq(students.isActive, true)));
  if (!student) throw new Error(`Brak aktywnego ucznia "${firstName}".`);

  const lessonId = await createLessonFromDraft(db, student.id, importToDraft(lesson), false);
  await saveLessonPrep(db, lessonId, { status, report: toDbReport(raw) });
  const [step] = await db
    .select({ id: programSteps.id })
    .from(programSteps)
    .where(and(eq(programSteps.studentId, student.id), isNull(programSteps.doneAt), isNull(programSteps.lessonId)))
    .orderBy(asc(programSteps.position))
    .limit(1);
  if (step) await db.update(programSteps).set({ lessonId }).where(eq(programSteps.id, step.id));
  await db.insert(events).values({ actor: "teacher", name: "lesson_prepared", studentId: student.id, lessonId });
  console.log(`/teacher/lessons/${lessonId}`);
  await pool.end();
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
