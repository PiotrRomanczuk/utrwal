import { and, eq, isNotNull, lte, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { newsletterIssues, newsletterSends } from "@/db/schema-newsletter";
import { subscribers } from "@/db/schema-subscribers";
import type { Recipient } from "@/features/newsletter/send-run";

// No "server-only": scripts/newsletter-send.ts runs this outside Next.

export const MAX_ATTEMPTS = 3;

/**
 * Approved issues whose time has come: the confirmed list at this moment becomes the issue's recipients,
 * and the issue moves to "sending". Someone confirming later waits for next week.
 */
export async function startDueIssues(now = new Date()): Promise<number> {
  const due = await db
    .select({ id: newsletterIssues.id })
    .from(newsletterIssues)
    .where(and(eq(newsletterIssues.status, "approved"), lte(newsletterIssues.scheduledFor, now)));
  for (const { id } of due) {
    await db.transaction(async (tx) => {
      await tx
        .insert(newsletterSends)
        .select(tx.select({ issueId: sql`${id}::uuid`.as("issue_id"), subscriberId: subscribers.id, status: sql`'pending'::newsletter_send_status`.as("status"), attempts: sql`0`.as("attempts"), providerId: sql`null`.as("provider_id"), error: sql`null`.as("error"), updatedAt: sql`now()`.as("updated_at"), sentAt: sql`null::timestamptz`.as("sent_at") }).from(subscribers).where(isNotNull(subscribers.confirmedAt)))
        .onConflictDoNothing();
      await tx.update(newsletterIssues).set({ status: "sending", updatedAt: new Date() }).where(eq(newsletterIssues.id, id));
    });
  }
  return due.length;
}

export async function sendingIssues() {
  return db.select().from(newsletterIssues).where(eq(newsletterIssues.status, "sending"));
}

/** Locks the next recipients: new ones, failed ones with attempts left, and ones stuck by a crash (10 min). */
export async function claimRecipients(issueId: string, limit: number): Promise<Recipient[]> {
  const result = await db.execute<{ subscriber_id: string; email: string; level: string | null; token: string }>(sql`
    with next as (
      select issue_id, subscriber_id from newsletter_sends
      where issue_id = ${issueId}
        and (status = 'pending'
          or (status = 'failed' and attempts < ${MAX_ATTEMPTS})
          or (status = 'sending' and updated_at < now() - interval '10 minutes'))
      limit ${limit}
      for update skip locked
    )
    update newsletter_sends s set status = 'sending', attempts = s.attempts + 1, updated_at = now()
    from next, subscribers sub
    where s.issue_id = next.issue_id and s.subscriber_id = next.subscriber_id and sub.id = s.subscriber_id
    returning s.subscriber_id, sub.email, sub.level, sub.unsubscribe_token as token`);
  return result.rows.map((row) => ({ subscriberId: row.subscriber_id, email: row.email, level: row.level, token: row.token }));
}

function sendRow(issueId: string, subscriberId: string) {
  return and(eq(newsletterSends.issueId, issueId), eq(newsletterSends.subscriberId, subscriberId));
}

export async function markSent(issueId: string, subscriberId: string, providerId: string) {
  await db.update(newsletterSends).set({ status: "sent", providerId, error: null, sentAt: new Date(), updatedAt: new Date() }).where(sendRow(issueId, subscriberId));
}

export async function markFailed(issueId: string, subscriberId: string, error: string) {
  await db.update(newsletterSends).set({ status: "failed", error, updatedAt: new Date() }).where(sendRow(issueId, subscriberId));
}

export async function releaseRecipient(issueId: string, subscriberId: string) {
  await db
    .update(newsletterSends)
    .set({ status: "pending", attempts: sql`greatest(${newsletterSends.attempts} - 1, 0)`, updatedAt: new Date() })
    .where(sendRow(issueId, subscriberId));
}

/** The issue is "sent" once nobody waits and every failure has used up its attempts. */
export async function finishIfDone(issueId: string): Promise<boolean> {
  const [open] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(newsletterSends)
    .where(and(eq(newsletterSends.issueId, issueId), sql`(${newsletterSends.status} in ('pending', 'sending') or (${newsletterSends.status} = 'failed' and ${newsletterSends.attempts} < ${MAX_ATTEMPTS}))`));
  if (open.count > 0) return false;
  await db.update(newsletterIssues).set({ status: "sent", sentAt: new Date(), updatedAt: new Date() }).where(eq(newsletterIssues.id, issueId));
  return true;
}
