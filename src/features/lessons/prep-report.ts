import { z } from "zod";

/** Ready-lesson checks A–D: format, content, fit, games. */
export const PREP_CHECK_IDS = ["A", "B", "C", "D"] as const;
export type PrepCheckId = (typeof PREP_CHECK_IDS)[number];

export const PREP_CHECK_LABELS: Record<PrepCheckId, string> = {
  A: "Format",
  B: "Treść",
  C: "Dopasowanie",
  D: "Gry",
};

export const PREP_STATUSES = ["none", "generating", "ready", "failed"] as const;
export type PrepStatus = (typeof PREP_STATUSES)[number];

export const prepCheck = z.object({
  ok: z.boolean(),
  summary: z.string(),
  details: z.array(z.string()).default([]),
});

export const prepReport = z.object({
  generatedAt: z.string(),
  models: z.object({ writer: z.string(), solver: z.string(), reviewer: z.string() }),
  attempts: z.number().int().nonnegative(),
  checks: z.object({ A: prepCheck, B: prepCheck, C: prepCheck, D: prepCheck }),
});

export type PrepCheck = z.infer<typeof prepCheck>;
export type PrepReport = z.infer<typeof prepReport>;

type PrepState = { prepStatus: PrepStatus; prepReport: unknown };

/** Stored JSON → report, or null when it is missing or does not match the schema. */
export function parsePrepReport(value: unknown): PrepReport | null {
  const parsed = prepReport.safeParse(value);
  return parsed.success ? parsed.data : null;
}

/** Ready = status "ready" and every check A–D green; no teacher click is needed. */
export function isLessonReady(lesson: PrepState): boolean {
  if (lesson.prepStatus !== "ready") return false;
  const report = parsePrepReport(lesson.prepReport);
  return report !== null && PREP_CHECK_IDS.every((id) => report.checks[id].ok);
}

/** "B: 2 z 12 zadań niejednoznaczne" for every red check, in A–D order. */
export function failedCheckSummaries(value: unknown): string[] {
  const report = parsePrepReport(value);
  if (!report) return [];
  return PREP_CHECK_IDS.filter((id) => !report.checks[id].ok).map((id) => `${id}: ${report.checks[id].summary}`);
}
