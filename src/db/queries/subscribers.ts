import "server-only";
import { and, desc, eq, isNotNull, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { subscribers } from "@/db/schema-subscribers";
import { CONFIRM_DAYS } from "./subscriber-expiry";
import type { Campaign } from "@/features/subscribers/campaign";
import type { Subscription } from "@/features/subscribers/subscription";

/**
 * Signing up again renews consent and the level (a form without a level keeps the old one).
 * Source and campaign stay as first recorded: they answer "what brought this person here".
 */
export async function saveSubscriber({ email, level, source }: Subscription, campaign: Campaign) {
  const [row] = await db
    .insert(subscribers)
    .values({ email, source, level, ...campaign })
    .onConflictDoUpdate({
      target: subscribers.email,
      set: { level: sql`coalesce(excluded.level, ${subscribers.level})`, consentAt: sql`now()` },
    })
    .returning({ token: subscribers.unsubscribeToken, confirmedAt: subscribers.confirmedAt, confirmSentAt: subscribers.confirmSentAt });
  return row;
}

/** Sign-up while mails cannot be sent yet: the consent checkbox alone confirms the address. */
export async function confirmWithoutMail(token: string) {
  await db.update(subscribers).set({ confirmedAt: sql`coalesce(${subscribers.confirmedAt}, now())` }).where(eq(subscribers.unsubscribeToken, token));
}

export async function markConfirmSent(token: string) {
  await db.update(subscribers).set({ confirmSentAt: sql`now()` }).where(eq(subscribers.unsubscribeToken, token));
}

/** The confirm button; true also for an address confirmed earlier, false for an unknown or expired link. */
export async function confirmSubscriber(token: string): Promise<boolean> {
  const [row] = await db
    .update(subscribers)
    .set({ confirmedAt: sql`coalesce(${subscribers.confirmedAt}, now())` })
    .where(and(eq(subscribers.unsubscribeToken, token), sql`(${subscribers.confirmedAt} is not null or ${subscribers.consentAt} > now() - make_interval(days => ${CONFIRM_DAYS}))`))
    .returning({ id: subscribers.id });
  return Boolean(row);
}

/** The address behind an unsubscribe link, or null when the link is unknown or already used. */
export async function findSubscriberEmail(token: string): Promise<string | null> {
  const [row] = await db.select({ email: subscribers.email }).from(subscribers).where(eq(subscribers.unsubscribeToken, token));
  return row?.email ?? null;
}

/** Withdrawn consent: the address leaves the list for good. True when a row was deleted. */
export async function deleteSubscriber(token: string): Promise<boolean> {
  const deleted = await db.delete(subscribers).where(eq(subscribers.unsubscribeToken, token)).returning({ id: subscribers.id });
  return deleted.length > 0;
}

export type SubscriberRow = Awaited<ReturnType<typeof listSubscribers>>[number];

/** The whole list for the teacher panel and the CSV export, newest first. */
export async function listSubscribers() {
  return db
    .select({
      email: subscribers.email,
      level: subscribers.level,
      source: subscribers.source,
      utmSource: subscribers.utmSource,
      utmMedium: subscribers.utmMedium,
      utmCampaign: subscribers.utmCampaign,
      unsubscribeToken: subscribers.unsubscribeToken,
      consentAt: subscribers.consentAt,
      confirmedAt: subscribers.confirmedAt,
      createdAt: subscribers.createdAt,
    })
    .from(subscribers)
    .orderBy(desc(subscribers.createdAt));
}

/** Confirmed addresses: the ones an issue goes to. */
export async function countSubscribers(): Promise<number> {
  const [row] = await db.select({ count: sql<number>`count(*)::int` }).from(subscribers).where(isNotNull(subscribers.confirmedAt));
  return row?.count ?? 0;
}
