import "server-only";
import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { events } from "@/db/schema";
import { isGameSlug, type GameSlug } from "@/features/games/catalog";

export type LastRound = { game: GameSlug; score: number; total: number; rounds: number; occurredAt: Date };

/**
 * The student's latest finished round per game (daily review rounds left out), within one lesson
 * or across all of them. Read from `round_finished` events, so nothing new is written while playing.
 */
export async function getLastRounds(studentId: string, lessonId?: string): Promise<LastRound[]> {
  const game = sql<string>`${events.props}->>'game'`;
  const rows = await db
    .select({
      game,
      score: sql<number>`(${events.props}->>'score')::int`,
      total: sql<number>`(${events.props}->>'total')::int`,
      rounds: sql<number>`count(*) over (partition by ${game})::int`,
      occurredAt: events.occurredAt,
      rank: sql<number>`row_number() over (partition by ${game} order by ${events.occurredAt} desc)::int`,
    })
    .from(events)
    .where(
      and(
        eq(events.studentId, studentId),
        eq(events.name, "round_finished"),
        sql`coalesce((${events.props}->>'isReview')::boolean, false) = false`,
        lessonId ? eq(events.lessonId, lessonId) : undefined,
      ),
    )
    .orderBy(desc(events.occurredAt));
  return rows
    .filter((row) => row.rank === 1 && isGameSlug(row.game))
    .map(({ game: slug, score, total, rounds, occurredAt }) => ({ game: slug as GameSlug, score, total, rounds, occurredAt }));
}
