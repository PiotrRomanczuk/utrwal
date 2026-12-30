import { afterEach, describe, expect, it, vi } from "vitest";
import { canSendEmail, emailTransport } from "./send";

afterEach(() => vi.unstubAllEnvs());

describe("canSendEmail", () => {
  it("is true with the outbox outside production", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("EMAIL_TRANSPORT", "");
    expect(emailTransport()).toBe("outbox");
    expect(canSendEmail()).toBe(true);
  });

  it("is false in production until Resend has a key and a sender", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("EMAIL_TRANSPORT", "");
    vi.stubEnv("RESEND_API_KEY", "");
    vi.stubEnv("EMAIL_FROM", "");
    expect(canSendEmail()).toBe(false);
    vi.stubEnv("RESEND_API_KEY", "re_x");
    vi.stubEnv("EMAIL_FROM", "Ściąga <a@example.com>");
    expect(canSendEmail()).toBe(true);
  });
});
