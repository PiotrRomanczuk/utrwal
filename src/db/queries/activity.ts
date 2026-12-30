import "server-only";
import { and, desc, eq, gt, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { events, lessons } from "@/db/schema";
import type { ActivityEvent } from "@/features/teacher/activity-text";

const TIMELINE_DAYS = 14;
const TIMELINE_LIMIT = 400;

/** The student's activity of the last two weeks, newest first, with lesson dates for the labels. */
export async function getRecentActivity(studentId: string): Promise<ActivityEvent[]> {
  const rows = await db
    .select({ occurredAt: events.occurredAt, name: events.name, props: events.props, lessonDate: lessons.lessonDate })
    .from(events)
    .leftJoin(lessons, eq(events.lessonId, lessons.id))
    .where(and(eq(events.studentId, studentId), gt(events.occurredAt, sql`now() - make_interval(days => ${TIMELINE_DAYS})`)))
    .orderBy(desc(events.occurredAt))
    .limit(TIMELINE_LIMIT);
  return rows;
}

/** Minutes of finished rounds and completed daily reviews since fromIso (Warsaw time). */
export async function getPracticeTime(studentId: string, fromIso: string) {
  const since = sql`(${fromIso}::date)::timestamp at time zone 'Europe/Warsaw'`;
  const [row] = await db
    .select({
      seconds: sql<number>`coalesce(sum((${events.props}->>'seconds')::int) filter (where ${events.name} = 'round_finished'), 0)::int`,
      reviews: sql<number>`count(*) filter (where ${events.name} = 'review_completed')::int`,
      lessonsOpened: sql<number>`count(distinct ${events.lessonId}) filter (where ${events.name} = 'lesson_opened')::int`,
    })
    .from(events)
    .where(and(eq(events.studentId, studentId), sql`${events.occurredAt} >= ${since}`));
  return row;
}
