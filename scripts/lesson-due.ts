import { config } from "dotenv";
import { and, eq, isNotNull } from "drizzle-orm";

config({ path: ".env.local", quiet: true });

/**
 * Usage: npm run lesson:due [-- --all]
 * For every active student with a regular lesson day: refreshes next_lesson_date and prints one JSON line
 * per lesson that still needs preparing (no lesson of any status exists for that date yet).
 * `--all` prints every student, prepared or not (diagnostics).
 */
async function main() {
  const isAll = process.argv.includes("--all");
  const { db, pool } = await import("../src/db/client");
  const { lessons, students } = await import("../src/db/schema");
  const { upcomingLessonDate } = await import("../src/lib/next-lesson-date");
  const { daysUntil } = await import("../src/lib/dates");
  const { lastLessonDate } = await import("../src/features/lessons/prepare/brief-input");

  const rows = await db.select().from(students).where(and(eq(students.isActive, true), isNotNull(students.lessonWeekday)));
  for (const student of rows) {
    const lessonDate = upcomingLessonDate(student);
    if (!lessonDate) continue;
    if (student.nextLessonDate !== lessonDate) await db.update(students).set({ nextLessonDate: lessonDate }).where(eq(students.id, student.id));
    const existing = await db
      .select({ id: lessons.id, prepStatus: lessons.prepStatus })
      .from(lessons)
      .where(and(eq(lessons.studentId, student.id), eq(lessons.lessonDate, lessonDate)));
    if (existing.length && !isAll) continue;
    console.log(
      JSON.stringify({
        firstName: student.firstName,
        lessonDate,
        daysUntil: daysUntil(lessonDate),
        lastLessonDate: lastLessonDate(lessonDate),
        lessonTime: student.lessonTime,
        calendarTitlePrefix: `Ang ${student.firstName}`,
        ...(isAll ? { existing: existing.map((lesson) => lesson.prepStatus) } : {}),
      }),
    );
  }
  await pool.end();
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
