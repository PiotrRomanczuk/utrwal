import "server-only";
import { cache } from "react";
import { and, asc, desc, eq, gt, inArray, isNull, max, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { attempts, exercises, itemProgress, items, lessons, students, tasks } from "@/db/schema";
import { isDue } from "@/lib/leitner";
import { streakLength } from "@/lib/streak";
import { exerciseColumns, itemColumns, lessonColumns, studentColumns, taskColumns } from "./student-columns";

// Student-facing queries list their columns explicitly (student-columns.ts) so teacher-only fields
// (teacher_notes_md, plan_md, rationale_md, prep_report, profile, drafts) can never reach a student page.

export type StudentView = Awaited<ReturnType<typeof getStudentByToken>> & object;
export type PracticeItem = Awaited<ReturnType<typeof getPracticeItems>>[number];
export type PracticeExercise = Awaited<ReturnType<typeof getPracticeExercises>>[number];

export const getStudentByToken = cache(async (token: string) => {
  const [student] = await db
    .select(studentColumns)
    .from(students)
    .where(and(eq(students.accessToken, token), eq(students.isActive, true)));
  return student ?? null;
});

const publishedOf = (studentId: string) => and(eq(lessons.studentId, studentId), eq(lessons.isPublished, true));

/** Newest first; two lessons on one day (a class split in two) keep the later-created one first. */
export const getPublishedLessons = cache(async (studentId: string) =>
  db.select(lessonColumns).from(lessons).where(publishedOf(studentId)).orderBy(desc(lessons.lessonDate), desc(lessons.createdAt)),
);

export async function getPublishedLesson(studentId: string, lessonId: string) {
  const [lesson] = await db
    .select(lessonColumns)
    .from(lessons)
    .where(and(publishedOf(studentId), eq(lessons.id, lessonId)));
  return lesson ?? null;
}

export async function getLessonItems(lessonId: string) {
  return db.select(itemColumns).from(items).where(eq(items.lessonId, lessonId)).orderBy(asc(items.position));
}

export async function getLessonTasks(lessonId: string) {
  return db
    .select(taskColumns)
    .from(tasks)
    .where(eq(tasks.lessonId, lessonId))
    .orderBy(asc(tasks.position));
}

async function lessonScope(studentId: string, lessonId?: string): Promise<string[]> {
  const published = await getPublishedLessons(studentId);
  const ids = published.map((lesson) => lesson.id);
  return lessonId ? ids.filter((id) => id === lessonId) : ids;
}

/** Words and idioms from published lessons (one lesson or all of them). */
export async function getPracticeItems(studentId: string, lessonId?: string) {
  const ids = await lessonScope(studentId, lessonId);
  if (!ids.length) return [];
  return db.select(itemColumns).from(items).where(inArray(items.lessonId, ids)).orderBy(asc(items.position));
}

export async function getSharedVerbs() {
  return db
    .select(itemColumns)
    .from(items)
    .where(and(isNull(items.studentId), eq(items.kind, "irregular_verb")))
    .orderBy(asc(items.position));
}

/** Exercises of published lessons; `types` narrows them to one game (gaps/fixes or reading questions). */
export async function getPracticeExercises(studentId: string, lessonId?: string, types?: Array<(typeof exercises.type.enumValues)[number]>) {
  const ids = await lessonScope(studentId, lessonId);
  if (!ids.length) return [];
  const scope = inArray(exercises.lessonId, ids);
  return db
    .select(exerciseColumns)
    .from(exercises)
    .where(types ? and(scope, inArray(exercises.type, types)) : scope)
    .orderBy(asc(exercises.position));
}

export async function getProgressMap(studentId: string) {
  const rows = await db
    .select({ itemId: itemProgress.itemId, box: itemProgress.box, dueAt: itemProgress.dueAt })
    .from(itemProgress)
    .where(eq(itemProgress.studentId, studentId));
  return new Map(rows.map((row) => [row.itemId, { box: row.box, dueAt: row.dueAt }]));
}

/** All practice items in a scope (one lesson or every published lesson), due or not. */
export async function countPracticeItems(studentId: string, lessonId?: string): Promise<number> {
  return (await getPracticeItems(studentId, lessonId)).length;
}

export async function countDueItems(studentId: string, lessonId?: string): Promise<number> {
  const [practiceItems, progress] = await Promise.all([
    getPracticeItems(studentId, lessonId),
    getProgressMap(studentId),
  ]);
  const now = new Date();
  return practiceItems.filter((item) => isDue(progress.get(item.id), now)).length;
}

const STREAK_LOOKBACK_DAYS = 366;

/** Days in a row (Warsaw time) with at least one answer; see streakLength. */
export async function getPracticeStreak(studentId: string, today: string): Promise<number> {
  const day = sql<string>`to_char(${attempts.createdAt} at time zone 'Europe/Warsaw', 'YYYY-MM-DD')`;
  const rows = await db
    .selectDistinct({ day })
    .from(attempts)
    .where(and(eq(attempts.studentId, studentId), gt(attempts.createdAt, sql`now() - make_interval(days => ${STREAK_LOOKBACK_DAYS})`)));
  return streakLength(rows.map((row) => row.day), today);
}

/** Item or exercise id → latest wrong answer in the last `hours`; feeds the "Powtórz błędne" lock. */
export async function getRecentlyMissedIds(studentId: string, hours: number): Promise<Map<string, Date>> {
  const id = sql<string>`coalesce(${attempts.itemId}, ${attempts.exerciseId})`;
  const since = gt(attempts.createdAt, sql`now() - make_interval(hours => ${hours})`);
  const rows = await db
    .select({ id, lastMissedAt: max(attempts.createdAt) })
    .from(attempts)
    .where(and(eq(attempts.studentId, studentId), eq(attempts.isCorrect, false), since))
    .groupBy(id);
  return new Map(rows.flatMap((row) => (row.id && row.lastMissedAt ? [[row.id, row.lastMissedAt] as const] : [])));
}
