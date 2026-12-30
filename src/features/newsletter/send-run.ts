import { EmailError, type EmailMessage, type SentEmail } from "@/lib/email/message";

export type Recipient = { subscriberId: string; email: string; level: string | null; token: string };

export type SendDeps = {
  /** Locks up to `limit` recipients of the issue that still need the mail (new, retryable, or stuck). */
  claim: (limit: number) => Promise<Recipient[]>;
  render: (recipient: Recipient) => EmailMessage;
  send: (message: EmailMessage) => Promise<SentEmail>;
  markSent: (subscriberId: string, providerId: string) => Promise<void>;
  markFailed: (subscriberId: string, error: string) => Promise<void>;
  /** Gives a claimed recipient back untouched (quota used up: tomorrow's run sends it). */
  release: (subscriberId: string) => Promise<void>;
  sleep: (ms: number) => Promise<void>;
  log?: (line: string) => void;
};

export type SendSummary = { sent: number; failed: number; isQuotaExceeded: boolean };

const BATCH = 50;
/** Resend allows about 2 requests a second on the free plan. */
const PAUSE_MS = 600;

/** Sends one issue batch by batch until nobody is left or the provider's quota stops it. */
export async function runSend(deps: SendDeps): Promise<SendSummary> {
  const summary: SendSummary = { sent: 0, failed: 0, isQuotaExceeded: false };
  for (let batch = await deps.claim(BATCH); batch.length; batch = await deps.claim(BATCH)) {
    for (const [index, recipient] of batch.entries()) {
      if (summary.isQuotaExceeded) {
        await deps.release(recipient.subscriberId);
        continue;
      }
      try {
        const { id } = await deps.send(deps.render(recipient));
        await deps.markSent(recipient.subscriberId, id);
        summary.sent += 1;
      } catch (error) {
        if (error instanceof EmailError && error.isQuotaExceeded) {
          summary.isQuotaExceeded = true;
          await deps.release(recipient.subscriberId);
          deps.log?.("Limit dostawcy wyczerpany, reszta pójdzie w następnym przebiegu.");
          continue;
        }
        await deps.markFailed(recipient.subscriberId, error instanceof Error ? error.message.slice(0, 300) : "error");
        summary.failed += 1;
      }
      if (index < batch.length - 1) await deps.sleep(PAUSE_MS);
    }
    if (summary.isQuotaExceeded) break;
  }
  return summary;
}
