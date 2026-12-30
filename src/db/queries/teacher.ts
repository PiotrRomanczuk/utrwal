import "server-only";
import { and, asc, desc, eq, isNotNull, ne, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { attempts, exercises, items, lessons, students, tasks } from "@/db/schema";
import { DEMO_TOKEN } from "@/lib/demo";

export async function listStudents() {
  return db
    .select({
      id: students.id,
      firstName: students.firstName,
      grade: students.grade,
    })
    .from(students)
    // The public demo account is not a real student and stays out of the panel.
    .where(and(eq(students.isActive, true), ne(students.accessToken, DEMO_TOKEN)))
    .orderBy(asc(students.firstName));
}

export async function getStudent(studentId: string) {
  const [student] = await db.select().from(students).where(eq(students.id, studentId));
  return student ?? null;
}

export async function listLessons(studentId: string) {
  return db
    .select({ id: lessons.id, lessonDate: lessons.lessonDate, title: lessons.title, isPublished: lessons.isPublished })
    .from(lessons)
    .where(eq(lessons.studentId, studentId))
    .orderBy(desc(lessons.lessonDate));
}

export async function getLessonForEditor(lessonId: string) {
  const [lesson] = await db.select().from(lessons).where(eq(lessons.id, lessonId));
  if (!lesson) return null;
  const [student, lessonItems, lessonExercises, lessonTasks] = await Promise.all([
    getStudent(lesson.studentId),
    db.select().from(items).where(eq(items.lessonId, lessonId)).orderBy(asc(items.position)),
    db.select().from(exercises).where(eq(exercises.lessonId, lessonId)).orderBy(asc(exercises.position)),
    db.select().from(tasks).where(eq(tasks.lessonId, lessonId)).orderBy(asc(tasks.position)),
  ]);
  if (!student) return null;
  return { lesson, student, items: lessonItems, exercises: lessonExercises, tasks: lessonTasks };
}

export type ItemAccuracy = { itemId: string; en: string; total: number; correct: number; wrong: number };

/** Per-item accuracy across all games, weakest first. */
export async function getItemAccuracy(studentId: string): Promise<ItemAccuracy[]> {
  const correct = sql<number>`count(*) filter (where ${attempts.isCorrect})::int`;
  const total = sql<number>`count(*)::int`;
  const rows = await db
    .select({ itemId: items.id, en: items.en, total, correct })
    .from(attempts)
    .innerJoin(items, eq(attempts.itemId, items.id))
    .where(eq(attempts.studentId, studentId))
    .groupBy(items.id, items.en);
  return rows
    .map((row) => ({ ...row, wrong: row.total - row.correct }))
    .sort((a, b) => a.correct / a.total - b.correct / b.total);
}

export async function getLastActivity(studentId: string) {
  const [last] = await db
    .select({ game: attempts.game, createdAt: attempts.createdAt })
    .from(attempts)
    .where(eq(attempts.studentId, studentId))
    .orderBy(desc(attempts.createdAt))
    .limit(1);
  return last ?? null;
}

export async function getOverallAccuracy(studentId: string) {
  const [row] = await db
    .select({
      total: sql<number>`count(*)::int`,
      correct: sql<number>`count(*) filter (where ${attempts.isCorrect})::int`,
    })
    .from(attempts)
    .where(eq(attempts.studentId, studentId));
  return row;
}

export type TaskAnswerRow = { id: string; lessonId: string; taskText: string; answerText: string; answeredAt: Date };

/** The student's latest written homework answers, newest first. */
export async function listTaskAnswers(studentId: string, limit = 10): Promise<TaskAnswerRow[]> {
  const rows = await db
    .select({ id: tasks.id, lessonId: tasks.lessonId, taskText: tasks.text, answerText: tasks.answerText, answeredAt: tasks.answeredAt })
    .from(tasks)
    .innerJoin(lessons, eq(tasks.lessonId, lessons.id))
    .where(and(eq(lessons.studentId, studentId), isNotNull(tasks.answerText), isNotNull(tasks.answeredAt)))
    .orderBy(desc(tasks.answeredAt))
    .limit(limit);
  return rows.flatMap((row) => (row.answerText !== null && row.answeredAt !== null ? [{ ...row, answerText: row.answerText, answeredAt: row.answeredAt }] : []));
}
