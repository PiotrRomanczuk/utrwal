import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import type { ReviewFn } from "./deps";
import type { Checks } from "./report";
import type { PrepareBrief, PreparedLesson } from "./types";

/** verdict.json written by the review command (e.g. a Claude Code session reading review-input.json). */
export const reviewVerdict = z.object({
  pass: z.boolean(),
  scores: z.record(z.string(), z.number()),
  issues: z.array(z.object({ path: z.string(), problem: z.string(), fix: z.string() })),
});
export type ReviewVerdictFile = z.infer<typeof reviewVerdict>;

export type ReviewInput = { brief: PrepareBrief; lesson: PreparedLesson; checks: Checks | null; round: number };

const REVIEW_TIMEOUT_MS = 30 * 60 * 1000;

export function writeReviewInput(dir: string, input: ReviewInput): string {
  const file = path.join(dir, "review-input.json");
  writeFileSync(file, `${JSON.stringify(input, null, 2)}\n`);
  return file;
}

/** One writer-facing line per reviewer issue. */
export function verdictIssues(verdict: ReviewVerdictFile): string[] {
  return verdict.issues.map((issue) => `${issue.path}: ${issue.problem} → ${issue.fix}`);
}

/**
 * Review hook for the CLI: writes $DIR/review-input.json, runs the shell command with DIR set, reads
 * and validates $DIR/verdict.json. A failing command or an invalid verdict throws (the job fails
 * loudly instead of looping on a broken reviewer).
 */
export function commandReview(dir: string, command: string, log: (line: string) => void): ReviewFn {
  let round = 0;
  return async (brief, lesson, checks) => {
    round += 1;
    writeReviewInput(dir, { brief, lesson, checks, round });
    const verdictFile = path.join(dir, "verdict.json");
    rmSync(verdictFile, { force: true });
    log(`recenzja ${round}: ${command}`);
    const run = spawnSync("sh", ["-c", command], { env: { ...process.env, DIR: dir }, stdio: "inherit", timeout: REVIEW_TIMEOUT_MS });
    if (run.status !== 0) throw new Error(`Recenzja: komenda zakończona kodem ${run.status ?? run.signal}`);
    if (!existsSync(verdictFile)) throw new Error("Recenzja: brak verdict.json");
    const parsed = reviewVerdict.safeParse(JSON.parse(readFileSync(verdictFile, "utf8")));
    if (!parsed.success) throw new Error(`Recenzja: zły verdict.json (${parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; ")})`);
    return { pass: parsed.data.pass, issues: verdictIssues(parsed.data) };
  };
}
