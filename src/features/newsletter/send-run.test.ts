import { describe, expect, it, vi } from "vitest";
import { EmailError } from "@/lib/email/message";
import { runSend, type Recipient, type SendDeps } from "./send-run";

const people = (count: number): Recipient[] => Array.from({ length: count }, (_, n) => ({ subscriberId: `s${n}`, email: `p${n}@example.com`, level: null, token: `t${n}` }));

function deps(queue: Recipient[], send: SendDeps["send"]) {
  const log = { sent: [] as string[], failed: [] as string[], released: [] as string[] };
  const value: SendDeps = {
    claim: async (limit) => queue.splice(0, limit),
    render: (recipient) => ({ to: recipient.email, subject: "S", html: "h", text: "t" }),
    send,
    markSent: async (id) => void log.sent.push(id),
    markFailed: async (id) => void log.failed.push(id),
    release: async (id) => void log.released.push(id),
    sleep: async () => undefined,
  };
  return { value, log };
}

describe("runSend", () => {
  it("sends every claimed recipient in batches and records failures", async () => {
    const send = vi.fn(async (message: { to: string }) => {
      if (message.to === "p3@example.com") throw new EmailError("bad address", false);
      return { id: `id-${message.to}` };
    });
    const { value, log } = deps(people(120), send);
    const summary = await runSend(value);
    expect(summary).toEqual({ sent: 119, failed: 1, isQuotaExceeded: false });
    expect(log.failed).toEqual(["s3"]);
    expect(send).toHaveBeenCalledTimes(120);
  });

  it("stops at the quota and gives the rest of the batch back", async () => {
    let calls = 0;
    const { value, log } = deps(people(5), async () => {
      calls += 1;
      if (calls === 3) throw new EmailError("quota", true, true);
      return { id: "x" };
    });
    const summary = await runSend(value);
    expect(summary).toEqual({ sent: 2, failed: 0, isQuotaExceeded: true });
    expect(log.released).toEqual(["s2", "s3", "s4"]);
  });
});
