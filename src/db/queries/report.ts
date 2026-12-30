import "server-only";
import { and, asc, desc, eq, gte, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { attempts, items, lessons, students, tasks } from "@/db/schema";
import { getPracticeTime } from "@/db/queries/activity";
import { getPracticeStreak } from "@/db/queries/student";
import type { WeeklyReportData } from "@/features/teacher/parent-report-text";

const WEAK_WORDS = 5;

/** Everything the weekly parent report needs, for the days fromIso..toIso (Warsaw time). */
export async function getWeeklyReportData(studentId: string, fromIso: string, toIso: string): Promise<WeeklyReportData | null> {
  const [student] = await db.select({ firstName: students.firstName }).from(students).where(eq(students.id, studentId));
  if (!student) return null;

  const since = sql`(${fromIso}::date)::timestamp at time zone 'Europe/Warsaw'`;
  const inWindow = and(eq(attempts.studentId, studentId), gte(attempts.createdAt, since));
  const [practice] = await db
    .select({
      days: sql<number>`count(distinct to_char(${attempts.createdAt} at time zone 'Europe/Warsaw', 'YYYY-MM-DD'))::int`,
      answers: sql<number>`count(*)::int`,
      correct: sql<number>`count(*) filter (where ${attempts.isCorrect})::int`,
    })
    .from(attempts)
    .where(inWindow);

  const wrong = sql<number>`count(*)::int`;
  const [weakWords, weekLessons, [latest], streak, time] = await Promise.all([
    db
      .select({ en: items.en, pl: items.pl, wrong })
      .from(attempts)
      .innerJoin(items, eq(attempts.itemId, items.id))
      .where(and(inWindow, eq(attempts.isCorrect, false)))
      .groupBy(items.en, items.pl)
      .orderBy(desc(wrong))
      .limit(WEAK_WORDS),
    db
      .select({ lessonDate: lessons.lessonDate, title: lessons.title })
      .from(lessons)
      .where(and(eq(lessons.studentId, studentId), eq(lessons.isPublished, true), gte(lessons.lessonDate, fromIso)))
      .orderBy(asc(lessons.lessonDate)),
    db
      .select({ id: lessons.id, lessonDate: lessons.lessonDate })
      .from(lessons)
      .where(and(eq(lessons.studentId, studentId), eq(lessons.isPublished, true)))
      .orderBy(desc(lessons.lessonDate))
      .limit(1),
    getPracticeStreak(studentId, toIso),
    getPracticeTime(studentId, fromIso),
  ]);
  const homeworkTasks = latest
    ? await db.select({ text: tasks.text, doneAt: tasks.doneAt }).from(tasks).where(eq(tasks.lessonId, latest.id)).orderBy(asc(tasks.position))
    : [];

  return {
    firstName: student.firstName,
    fromIso,
    toIso,
    lessons: weekLessons,
    practice: { ...practice, minutes: Math.round(time.seconds / 60), reviews: time.reviews, lessonsOpened: time.lessonsOpened },
    streak,
    homework: latest ? { lessonDate: latest.lessonDate, tasks: homeworkTasks.map((task) => ({ text: task.text, isDone: task.doneAt !== null })) } : null,
    weakWords: weakWords.map(({ en, pl }) => ({ en, pl })),
  };
}
