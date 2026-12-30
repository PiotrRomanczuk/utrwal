import "server-only";
import { gte, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { siteStats } from "@/db/schema-stats";
import type { StatEvent } from "@/features/stats/events";

export type StatKey = { day: string; event: StatEvent; detail: string; utmSource: string };

/** Adds one to the day's counter; the row appears on the first hit. */
export async function bumpStat(key: StatKey) {
  await db
    .insert(siteStats)
    .values({ ...key, count: 1 })
    .onConflictDoUpdate({
      target: [siteStats.day, siteStats.event, siteStats.detail, siteStats.utmSource],
      set: { count: sql`${siteStats.count} + 1` },
    });
}

export type StatRow = { event: string; detail: string; utmSource: string; count: number };

/** Totals since the given day (inclusive), summed over days. */
export async function sumStatsSince(day: string): Promise<StatRow[]> {
  return db
    .select({ event: siteStats.event, detail: siteStats.detail, utmSource: siteStats.utmSource, count: sql<number>`sum(${siteStats.count})::int` })
    .from(siteStats)
    .where(gte(siteStats.day, day))
    .groupBy(siteStats.event, siteStats.detail, siteStats.utmSource);
}
