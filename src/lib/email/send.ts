import { site } from "@/features/landing/site";
import { EmailError, type EmailMessage, type SentEmail } from "./message";
import { writeToOutbox } from "./outbox";
import { sendWithResend } from "./resend";

export { EmailError, type EmailMessage, type SentEmail } from "./message";

/** Where mails go: "outbox" (files, default outside production) or "resend" (required in production). */
export function emailTransport(): "outbox" | "resend" {
  const chosen = process.env.EMAIL_TRANSPORT;
  if (chosen === "outbox" || chosen === "resend") return chosen;
  return process.env.NODE_ENV === "production" ? "resend" : "outbox";
}

/**
 * False in production until Resend is set up (key + sender). Sign-ups then skip the confirmation mail and are
 * confirmed by the checkbox alone, as before the double opt-in, so the form keeps working.
 */
export function canSendEmail(): boolean {
  return emailTransport() === "outbox" || Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

export function outboxDir(): string {
  return process.env.EMAIL_OUTBOX_DIR ?? ".outbox";
}

/** The one entry point for every mail the app sends. */
export async function sendEmail(message: EmailMessage): Promise<SentEmail> {
  if (emailTransport() === "outbox") return writeToOutbox(message, outboxDir());
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) throw new EmailError("RESEND_API_KEY or EMAIL_FROM is not set", false);
  return sendWithResend(message, { apiKey, from, replyTo: site.email });
}

/** Absolute base for links in mails; SITE_URL overrides the public address (e.g. a new domain). */
export function siteUrl(): string {
  return (process.env.SITE_URL ?? site.url).replace(/\/$/, "");
}
