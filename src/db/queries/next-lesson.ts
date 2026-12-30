import "server-only";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { attempts, lessons, tasks } from "@/db/schema";
import type { UpcomingLesson } from "@/features/teacher/readiness";
import { getPracticeTime } from "./activity";

export type NextLessonBrief = {
  lastLesson: { id: string; lessonDate: string; title: string } | null;
  homework: { text: string; game: string | null; isDone: boolean }[];
  sinceLast: { minutes: number; answers: number; correct: number; reviews: number };
};

/** What the teacher needs before the next lesson: the last published lesson, its homework, and practice since that day. */
export async function getNextLessonBrief(studentId: string): Promise<NextLessonBrief> {
  const [lastLesson] = await db
    .select({ id: lessons.id, lessonDate: lessons.lessonDate, title: lessons.title })
    .from(lessons)
    .where(and(eq(lessons.studentId, studentId), eq(lessons.isPublished, true)))
    .orderBy(desc(lessons.lessonDate))
    .limit(1);
  if (!lastLesson) return { lastLesson: null, homework: [], sinceLast: { minutes: 0, answers: 0, correct: 0, reviews: 0 } };

  const since = sql`(${lastLesson.lessonDate}::date)::timestamp at time zone 'Europe/Warsaw'`;
  const [homework, practice, [answers]] = await Promise.all([
    db.select({ text: tasks.text, game: tasks.game, doneAt: tasks.doneAt }).from(tasks).where(eq(tasks.lessonId, lastLesson.id)).orderBy(asc(tasks.position)),
    getPracticeTime(studentId, lastLesson.lessonDate),
    db
      .select({ total: sql<number>`count(*)::int`, correct: sql<number>`count(*) filter (where ${attempts.isCorrect})::int` })
      .from(attempts)
      .where(and(eq(attempts.studentId, studentId), sql`${attempts.createdAt} >= ${since}`)),
  ]);
  return {
    lastLesson,
    homework: homework.map((task) => ({ text: task.text, game: task.game, isDone: task.doneAt !== null })),
    sinceLast: { minutes: Math.round(practice.seconds / 60), answers: answers.total, correct: answers.correct, reviews: practice.reviews },
  };
}

/** The lesson (draft or published) prepared for `lessonDate`; with several, a ready one first, then the latest edit. */
export async function getUpcomingLesson(studentId: string, lessonDate: string): Promise<UpcomingLesson | null> {
  // Fully qualified on purpose: drizzle renders a single-table select's columns bare, and inside
  // the subquery a bare "id" would bind to exercises.id / items.id.
  const lessonId = sql.raw(`"lessons"."id"`);
  const [lesson] = await db
    .select({
      id: lessons.id,
      title: lessons.title,
      isPublished: lessons.isPublished,
      prepStatus: lessons.prepStatus,
      prepReport: lessons.prepReport,
      hasPlan: sql<boolean>`btrim(${lessons.planMd}) <> ''`,
      exercises: sql<number>`(select count(*) from exercises e where e.lesson_id = ${lessonId})::int`,
      items: sql<number>`(select count(*) from items i where i.lesson_id = ${lessonId})::int`,
    })
    .from(lessons)
    .where(and(eq(lessons.studentId, studentId), eq(lessons.lessonDate, lessonDate)))
    .orderBy(desc(sql`${lessons.prepStatus} = 'ready'`), desc(lessons.updatedAt))
    .limit(1);
  return lesson ?? null;
}
