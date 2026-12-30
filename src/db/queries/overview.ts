import "server-only";
import { and, asc, eq, gte, ne, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { lessons, students } from "@/db/schema";
import { isLessonReady } from "@/features/lessons/prep-report";
import type { StudentOverview } from "@/features/teacher/attention";
import { todayIso } from "@/lib/dates";
import { DEMO_TOKEN } from "@/lib/demo";
import { upcomingLessonDate } from "@/lib/next-lesson-date";
import { levelSummary } from "@/features/levels/levels";
import { getLevelsByStudent } from "./levels";

/** "studentId|YYYY-MM-DD" of every lesson from today on that passed checks A–D. */
async function readyLessonKeys(): Promise<Set<string>> {
  const rows = await db
    .select({ studentId: lessons.studentId, lessonDate: lessons.lessonDate, prepStatus: lessons.prepStatus, prepReport: lessons.prepReport })
    .from(lessons)
    .where(and(gte(lessons.lessonDate, todayIso()), eq(lessons.prepStatus, "ready")));
  return new Set(rows.filter(isLessonReady).map((row) => `${row.studentId}|${row.lessonDate}`));
}

/** One row per active student: the last 7 days of practice and the latest published lesson's homework. */
export async function getStudentsOverview(): Promise<StudentOverview[]> {
  // Fully qualified on purpose: inside a subquery a bare "id" would bind to the subquery's own table.
  const studentId = sql.raw(`"students"."id"`);
  const latestLesson = sql`(select l.id from lessons l where l.student_id = ${studentId} and l.is_published order by l.lesson_date desc limit 1)`;
  const [levels, ready, rows] = await Promise.all([getLevelsByStudent(), readyLessonKeys(), db
    .select({
      id: students.id,
      firstName: students.firstName,
      grade: students.grade,
      manualNextLessonDate: students.nextLessonDate,
      lessonWeekday: students.lessonWeekday,
      lessonTime: students.lessonTime,
      lastActivity: sql<string | null>`(select max(a.created_at) from attempts a where a.student_id = ${studentId})`,
      answers7d: sql<number>`(select count(*) from attempts a where a.student_id = ${studentId} and a.created_at > now() - interval '7 days')::int`,
      correct7d: sql<number>`(select count(*) filter (where a.is_correct) from attempts a where a.student_id = ${studentId} and a.created_at > now() - interval '7 days')::int`,
      seconds7d: sql<number>`(select coalesce(sum((e.props->>'seconds')::int), 0) from events e where e.student_id = ${studentId} and e.name = 'round_finished' and e.occurred_at > now() - interval '7 days')::int`,
      homeworkDone: sql<number>`(select count(*) filter (where t.done_at is not null) from tasks t where t.lesson_id = ${latestLesson})::int`,
      homeworkTotal: sql<number>`(select count(*) from tasks t where t.lesson_id = ${latestLesson})::int`,
      hasPublishedLesson: sql<boolean>`exists (select 1 from lessons l where l.student_id = ${studentId} and l.is_published)`,
    })
    .from(students)
    // The public demo account is not a real student and stays out of the panel.
    .where(and(eq(students.isActive, true), ne(students.accessToken, DEMO_TOKEN)))
    .orderBy(asc(students.firstName))]);
  return rows.map(({ seconds7d, lastActivity, manualNextLessonDate, lessonWeekday, lessonTime, ...row }) => {
    const nextLessonDate = upcomingLessonDate({ nextLessonDate: manualNextLessonDate, lessonWeekday, lessonTime });
    return {
      ...row,
      nextLessonDate,
      isNextLessonReady: nextLessonDate !== null && ready.has(`${row.id}|${nextLessonDate}`),
      levels: levelSummary(levels.get(row.id) ?? []),
      lastActivity: lastActivity ? new Date(lastActivity) : null,
      minutes7d: Math.round(seconds7d / 60),
    };
  });
}
