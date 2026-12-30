"use server";

import { headers } from "next/headers";
import { confirmWithoutMail, markConfirmSent, saveSubscriber } from "@/db/queries/subscribers";
import { confirmEmail } from "@/features/newsletter/email/confirm-email";
import { canSendEmail, sendEmail, siteUrl } from "@/lib/email/send";
import { clientKey, createThrottle } from "@/lib/login-throttle";
import { countEvent } from "@/features/stats/count";
import { campaignFromReferer } from "./campaign";
import { parseSubscription } from "./subscription";

/** `email` and `hasConsent` refill the form after an error, because React resets it after every action. */
/** "saved" = confirmation mail sent; "joined" = on the list at once (mails not set up yet in production). */
export type SubscribeState = { status: "idle" | "saved" | "joined" | "error"; message: string | null; email?: string; hasConsent?: boolean };

const MESSAGES = {
  email: "To nie wygląda na adres e-mail. Sprawdź, czy nie ma literówki.",
  consent: "Zaznacz zgodę, żebym mógł wysyłać Ci materiały.",
  limit: "Za dużo prób z tego urządzenia. Spróbuj ponownie za kwadrans.",
  mail: "Nie udało się wysłać maila z potwierdzeniem. Spróbuj ponownie za chwilę.",
} as const;

const RESEND_AFTER_MS = 24 * 60 * 60 * 1000;

/**
 * Double opt-in: a new or unconfirmed address gets the confirmation link, at most once a day. A confirmed one
 * gets nothing, and the form looks the same either way, so it does not reveal who is on the list.
 */
async function sendConfirmation(email: string, row: Awaited<ReturnType<typeof saveSubscriber>>): Promise<boolean> {
  if (!row || row.confirmedAt) return true;
  if (row.confirmSentAt && Date.now() - row.confirmSentAt.getTime() < RESEND_AFTER_MS) return true;
  try {
    await sendEmail({ to: email, ...confirmEmail(siteUrl(), row.token), idempotencyKey: `confirm:${row.token}:${new Date().toISOString().slice(0, 10)}` });
  } catch (error) {
    console.error("[subscribe] confirmation mail failed:", error instanceof Error ? error.message : error);
    return false;
  }
  await markConfirmSent(row.token);
  return true;
}

// Ten sign-ups per address per 15 minutes is plenty for a family sharing Wi-Fi.
const throttle = createThrottle(10);
const isThrottled = process.env.NODE_ENV === "production";

export async function subscribe(_state: SubscribeState, formData: FormData): Promise<SubscribeState> {
  const requestHeaders = await headers();
  const key = clientKey(requestHeaders);
  const typed = { email: String(formData.get("email") ?? "").slice(0, 254), hasConsent: formData.get("consent") === "on" };
  if (isThrottled && throttle.isBlocked(key)) return { status: "error", message: MESSAGES.limit, ...typed };
  const parsed = parseSubscription(formData);
  if (!parsed.ok) {
    // A bot gets the same thank-you as a person and nothing is stored.
    if (parsed.error === "bot") return { status: "saved", message: null };
    return { status: "error", message: MESSAGES[parsed.error], ...typed };
  }
  throttle.recordFailure(key);
  const row = await saveSubscriber(parsed.value, campaignFromReferer(requestHeaders.get("referer")));
  await countEvent("subscribe", parsed.value.source);
  if (row && !canSendEmail()) {
    await confirmWithoutMail(row.token);
    return { status: "joined", message: null, email: parsed.value.email };
  }
  if (!(await sendConfirmation(parsed.value.email, row))) return { status: "error", message: MESSAGES.mail, ...typed };
  return { status: "saved", message: null, email: parsed.value.email };
}
