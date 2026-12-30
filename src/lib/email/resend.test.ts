import { describe, expect, it, vi } from "vitest";
import { EmailError } from "./message";
import { sendWithResend } from "./resend";

const config = { apiKey: "re_test", from: "Ściąga <sciaga@example.com>", replyTo: "me@example.com" };
const message = { to: "ola@example.com", subject: "Hej", html: "<p>Hej</p>", text: "Hej", idempotencyKey: "issue:1", headers: { "X-A": "1" } };

function reply(status: number, body: unknown) {
  return vi.fn(async () => new Response(JSON.stringify(body), { status }));
}

describe("sendWithResend", () => {
  it("posts one recipient with the key, the idempotency header and both bodies", async () => {
    const fetcher = reply(200, { id: "abc" });
    await expect(sendWithResend(message, config, fetcher)).resolves.toEqual({ id: "abc" });
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.resend.com/emails");
    expect(init.headers).toMatchObject({ Authorization: "Bearer re_test", "Idempotency-Key": "issue:1" });
    expect(JSON.parse(String(init.body))).toEqual({
      from: config.from,
      to: ["ola@example.com"],
      subject: "Hej",
      html: "<p>Hej</p>",
      text: "Hej",
      headers: { "X-A": "1" },
      reply_to: "me@example.com",
    });
  });

  it("marks a rate limit and a provider outage as retryable", async () => {
    for (const status of [429, 503]) {
      const error = await sendWithResend(message, config, reply(status, { name: "rate_limit_exceeded" })).catch((e: unknown) => e);
      expect(error).toBeInstanceOf(EmailError);
      expect((error as EmailError).isRetryable).toBe(true);
    }
  });

  it("tells a used-up quota apart and treats a bad request as final", async () => {
    const quota = (await sendWithResend(message, config, reply(429, { name: "daily_quota_exceeded" })).catch((e: unknown) => e)) as EmailError;
    expect(quota.isQuotaExceeded).toBe(true);
    const invalid = (await sendWithResend(message, config, reply(422, { name: "validation_error", message: "bad to" })).catch((e: unknown) => e)) as EmailError;
    expect(invalid.isRetryable).toBe(false);
    expect(invalid.message).toContain("bad to");
  });
});
