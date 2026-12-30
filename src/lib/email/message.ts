/** One e-mail ready to hand to a transport; `html` and `text` are both required, so every mail has a plain version. */
export type EmailMessage = {
  to: string;
  subject: string;
  html: string;
  text: string;
  headers?: Record<string, string>;
  /** Same key = the provider sends once, so a retry after a crash cannot double a mail. */
  idempotencyKey?: string;
};

export type SentEmail = { id: string };

/** `isRetryable`: a later attempt may succeed (rate limit, provider outage); false = the message itself is wrong. */
export class EmailError extends Error {
  constructor(
    message: string,
    readonly isRetryable: boolean,
    readonly isQuotaExceeded = false,
  ) {
    super(message);
    this.name = "EmailError";
  }
}
