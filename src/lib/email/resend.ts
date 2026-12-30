import { EmailError, type EmailMessage, type SentEmail } from "./message";

const ENDPOINT = "https://api.resend.com/emails";

type ResendConfig = { apiKey: string; from: string; replyTo?: string };

/** Sends through the Resend HTTP API (no SDK: one POST is all we need). */
export async function sendWithResend(message: EmailMessage, config: ResendConfig, fetcher: typeof fetch = fetch): Promise<SentEmail> {
  const response = await fetcher(ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "Content-Type": "application/json",
      ...(message.idempotencyKey ? { "Idempotency-Key": message.idempotencyKey } : {}),
    },
    body: JSON.stringify({
      from: config.from,
      to: [message.to],
      subject: message.subject,
      html: message.html,
      text: message.text,
      headers: message.headers,
      ...(config.replyTo ? { reply_to: config.replyTo } : {}),
    }),
  });
  if (response.ok) {
    const body = (await response.json()) as { id?: string };
    return { id: body.id ?? "" };
  }
  throw await resendError(response);
}

async function resendError(response: Response): Promise<EmailError> {
  const body = (await response.json().catch(() => ({}))) as { name?: string; message?: string };
  const detail = `Resend ${response.status}: ${body.name ?? ""} ${body.message ?? ""}`.trim();
  // The daily/monthly quota also answers 429; the next run of the send job continues tomorrow.
  const isQuotaExceeded = body.name === "daily_quota_exceeded" || body.name === "monthly_quota_exceeded";
  return new EmailError(detail, response.status === 429 || response.status >= 500, isQuotaExceeded);
}
