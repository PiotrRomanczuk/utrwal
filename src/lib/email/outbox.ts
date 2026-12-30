import { randomUUID } from "node:crypto";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { EmailMessage, SentEmail } from "./message";

/**
 * Development and E2E transport: every mail becomes a JSON file instead of leaving the machine.
 * File names start with a timestamp, so the newest file for an address is the last one sorted.
 */
export async function writeToOutbox(message: EmailMessage, dir: string): Promise<SentEmail> {
  await mkdir(dir, { recursive: true });
  const id = randomUUID();
  const name = `${Date.now()}-${message.to.replace(/[^a-z0-9@.-]/gi, "_")}-${id.slice(0, 8)}.json`;
  await writeFile(join(dir, name), JSON.stringify({ id, ...message }, null, 2));
  return { id };
}

/** The newest mail sent to `to`, or null; used by E2E tests to follow links from a mail. */
export async function latestOutboxMail(dir: string, to: string): Promise<(EmailMessage & { id: string }) | null> {
  const names = await readdir(dir).catch(() => [] as string[]);
  const suffix = to.replace(/[^a-z0-9@.-]/gi, "_");
  const mine = names.filter((name) => name.includes(`-${suffix}-`)).sort();
  const last = mine.at(-1);
  return last ? JSON.parse(await readFile(join(dir, last), "utf8")) : null;
}
