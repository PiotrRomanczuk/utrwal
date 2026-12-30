import { config } from "dotenv";
import { issueEmail } from "../src/features/newsletter/email/issue-email";
import { listUnsubscribeHeaders } from "../src/features/newsletter/email/links";
import { runSend } from "../src/features/newsletter/send-run";
import { sendEmail, siteUrl } from "../src/lib/email/send";

config({ path: ".env.local", quiet: true });

/**
 * Usage: npm run newsletter:send. Run every 5 minutes by ops/uwh/lesson-notes-newsletter-send.timer.
 * Starts approved issues whose time has come, then mails their recipients in batches. Safe to stop at any
 * moment: the next run continues, and the idempotency key keeps the provider from sending a mail twice.
 */
async function main() {
  const { pool } = await import("../src/db/client");
  const q = await import("../src/db/queries/newsletter-send");
  const started = await q.startDueIssues();
  if (started) console.log(`Ruszyła wysyłka wydań: ${started}`);
  const base = siteUrl();
  for (const issue of await q.sendingIssues()) {
    const summary = await runSend({
      claim: (limit) => q.claimRecipients(issue.id, limit),
      render: (recipient) => ({
        to: recipient.email,
        ...issueEmail(issue, recipient.level, base, recipient.token),
        headers: listUnsubscribeHeaders(base, recipient.token),
        idempotencyKey: `issue:${issue.id}:${recipient.subscriberId}`,
      }),
      send: sendEmail,
      markSent: (id, providerId) => q.markSent(issue.id, id, providerId),
      markFailed: (id, error) => q.markFailed(issue.id, id, error),
      release: (id) => q.releaseRecipient(issue.id, id),
      sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
      log: (line) => console.log(line),
    });
    const isDone = await q.finishIfDone(issue.id);
    if (summary.sent || summary.failed || isDone) console.log(`${issue.week}: wysłano ${summary.sent}, błędy ${summary.failed}${isDone ? ", wydanie zakończone" : ""}`);
    if (summary.isQuotaExceeded) break;
  }
  await pool.end();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
