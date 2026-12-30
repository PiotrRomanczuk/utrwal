import "server-only";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { newsletterIssues, newsletterSends } from "@/db/schema-newsletter";

const progress = {
  sent: sql<number>`count(*) filter (where ${newsletterSends.status} = 'sent')::int`,
  failed: sql<number>`count(*) filter (where ${newsletterSends.status} = 'failed')::int`,
  waiting: sql<number>`count(*) filter (where ${newsletterSends.status} in ('pending', 'sending'))::int`,
};

export type IssueProgress = { sent: number; failed: number; waiting: number };

/** Every issue, newest week first, with how far its sending got. */
export async function listIssues() {
  const issues = await db
    .select({ id: newsletterIssues.id, week: newsletterIssues.week, status: newsletterIssues.status, subject: newsletterIssues.subject, scheduledFor: newsletterIssues.scheduledFor })
    .from(newsletterIssues)
    .orderBy(desc(newsletterIssues.week));
  const counts = await db.select({ issueId: newsletterSends.issueId, ...progress }).from(newsletterSends).groupBy(newsletterSends.issueId);
  const byIssue = new Map(counts.map(({ issueId, ...rest }) => [issueId, rest]));
  return issues.map((issue) => ({ ...issue, progress: byIssue.get(issue.id) ?? { sent: 0, failed: 0, waiting: 0 } }));
}

export async function getIssue(id: string) {
  const [issue] = await db.select().from(newsletterIssues).where(eq(newsletterIssues.id, id));
  if (!issue) return null;
  const [counts] = await db.select(progress).from(newsletterSends).where(eq(newsletterSends.issueId, id));
  return { ...issue, progress: counts ?? { sent: 0, failed: 0, waiting: 0 } };
}

export type IssueDetail = NonNullable<Awaited<ReturnType<typeof getIssue>>>;
