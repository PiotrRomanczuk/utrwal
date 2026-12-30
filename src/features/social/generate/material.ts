import { and, desc, eq, gt, ne, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { attempts, exercises, items, lessons, socialPosts, students } from "@/db/schema";
import { DEMO_TOKEN } from "@/lib/demo";
import type { Material } from "./briefs";

const DAYS = 90;
const HARD_WORDS = 30;
const COVERED = 100;

export type FullMaterial = Material & {
  note: string;
  vocabulary: Array<{ kind: string; en: string; pl: string; example: string | null }>;
  hardWords: Array<{ en: string; pl: string; wrong: number; total: number; typicalWrongAnswers: string[] }>;
};

/**
 * Anonymised raw material for social posts from the last 90 days: corrections, fix/gap sentences,
 * vocabulary and the words students get wrong (pooled, so no single student's results show).
 * No names, no dates, no lesson titles; the demo student is excluded.
 */
export async function collectMaterial(db: Db): Promise<FullMaterial> {
  const recent = and(ne(students.accessToken, DEMO_TOKEN), gt(lessons.lessonDate, sql`current_date - ${DAYS}::int`));
  const lessonRows = await db.select({ corrections: lessons.corrections }).from(lessons).innerJoin(students, eq(lessons.studentId, students.id)).where(recent);
  const sentences = await db
    .select({ type: exercises.type, prompt: exercises.prompt, answers: exercises.answers, explanation: exercises.explanation })
    .from(exercises)
    .innerJoin(lessons, eq(exercises.lessonId, lessons.id))
    .innerJoin(students, eq(lessons.studentId, students.id))
    .where(and(recent, sql`${exercises.type} in ('fix', 'gap')`));
  const vocabulary = await db
    .select({ kind: items.kind, en: items.en, pl: items.pl, example: items.example })
    .from(items)
    .innerJoin(lessons, eq(items.lessonId, lessons.id))
    .innerJoin(students, eq(lessons.studentId, students.id))
    .where(recent);
  const hardWords = await db
    .select({
      en: items.en,
      pl: items.pl,
      wrong: sql<number>`count(*) filter (where not ${attempts.isCorrect})::int`,
      total: sql<number>`count(*)::int`,
      typicalWrongAnswers: sql<string[]>`(array_agg(distinct lower(${attempts.answer})) filter (where not ${attempts.isCorrect} and ${attempts.answer} is not null))[1:3]`,
    })
    .from(attempts)
    .innerJoin(items, eq(attempts.itemId, items.id))
    .innerJoin(students, eq(attempts.studentId, students.id))
    .where(ne(students.accessToken, DEMO_TOKEN))
    .groupBy(items.en, items.pl)
    .having(sql`count(*) filter (where not ${attempts.isCorrect}) >= 2`)
    .orderBy(desc(sql`count(*) filter (where not ${attempts.isCorrect})`))
    .limit(HARD_WORDS);
  const alreadyCovered = await db.select({ topic: socialPosts.topic, status: socialPosts.status }).from(socialPosts).orderBy(desc(socialPosts.createdAt)).limit(COVERED);

  return {
    note: "Anonymised material. Never reproduce exercise numbers, texts from worksheets, or anything that hints at a specific student or lesson.",
    corrections: lessonRows.flatMap((row) => row.corrections),
    sentences,
    vocabulary,
    hardWords,
    alreadyCovered,
  };
}

/** How many posts wait for the teacher or for their publish slot; the weekly job tops the queue up to a minimum. */
export async function countQueuedPosts(db: Db): Promise<number> {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(socialPosts)
    .where(sql`${socialPosts.status} in ('draft', 'approved')`);
  return row?.count ?? 0;
}
