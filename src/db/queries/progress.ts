import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { attempts } from "@/db/schema";
import { fillDays, lastDays, type DayAnswers } from "@/features/progress/days";
import { todayIso } from "@/lib/dates";

/** The student's game answers per day for the last two weeks (Warsaw days), all lessons together. */
export async function getDailyAnswers(studentId: string): Promise<DayAnswers[]> {
  const today = todayIso();
  const day = sql<string>`to_char(${attempts.createdAt} at time zone 'Europe/Warsaw', 'YYYY-MM-DD')`;
  const since = sql`(${lastDays(today)[0]}::date)::timestamp at time zone 'Europe/Warsaw'`;
  const rows = await db
    .select({
      date: day,
      good: sql<number>`count(*) filter (where ${attempts.isCorrect})::int`,
      review: sql<number>`count(*) filter (where not ${attempts.isCorrect})::int`,
    })
    .from(attempts)
    .where(and(eq(attempts.studentId, studentId), sql`${attempts.createdAt} >= ${since}`))
    .groupBy(sql`1`);
  return fillDays(rows, today);
}
