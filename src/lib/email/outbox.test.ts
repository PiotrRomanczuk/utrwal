import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { latestOutboxMail, writeToOutbox } from "./outbox";

let dir = "";
afterEach(() => rm(dir, { recursive: true, force: true }));

describe("outbox transport", () => {
  it("returns the newest mail for one address and ignores other addresses", async () => {
    dir = await mkdtemp(join(tmpdir(), "outbox-"));
    const base = { subject: "S", html: "<p>h</p>", text: "t" };
    await writeToOutbox({ ...base, to: "ola@example.com", text: "first" }, dir);
    await new Promise((resolve) => setTimeout(resolve, 5));
    await writeToOutbox({ ...base, to: "ola@example.com", text: "second" }, dir);
    await writeToOutbox({ ...base, to: "ala@example.com", text: "other" }, dir);
    expect((await latestOutboxMail(dir, "ola@example.com"))?.text).toBe("second");
    expect(await latestOutboxMail(dir, "nobody@example.com")).toBeNull();
  });

  it("returns null when the folder does not exist yet", async () => {
    dir = join(tmpdir(), "outbox-missing-folder");
    expect(await latestOutboxMail(dir, "ola@example.com")).toBeNull();
  });
});
