import { and, isNull, lt, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { subscribers } from "@/db/schema-subscribers";

// No "server-only" here: the daily job (scripts/newsletter-expire.ts) runs this outside Next.

/** Days an address waits for the confirm click before it is deleted (also the validity of the link). */
export const CONFIRM_DAYS = 7;

/** Addresses nobody confirmed within CONFIRM_DAYS leave the list; returns how many. */
export async function deleteUnconfirmed(): Promise<number> {
  const deleted = await db
    .delete(subscribers)
    .where(and(isNull(subscribers.confirmedAt), lt(subscribers.consentAt, sql`now() - make_interval(days => ${CONFIRM_DAYS})`)))
    .returning({ id: subscribers.id });
  return deleted.length;
}
