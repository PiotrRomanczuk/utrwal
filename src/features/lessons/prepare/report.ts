import type { PlayableRound } from "./playable";
import type { PrepReport as DbPrepReport } from "../prep-report";
import { prepReportShape, type CheckResult, type PrepReport } from "./types";
import type { VocabLevelResult } from "./vocab-level";

export type Checks = PrepReport["checks"];

const pct = (value: number) => `${(value * 100).toFixed(1)}%`;

export function checkA(issues: readonly string[]): CheckResult {
  return { ok: issues.length === 0, summary: issues.length ? `${issues.length} uwag` : "schemat, plan 60 min, stałe ćwiczenia i poprawki OK", details: [...issues] };
}

export function checkB(result: VocabLevelResult): CheckResult {
  const summary = `pokrycie ≤${result.level} ${pct(result.coverage)} (${result.tokens} tokenów, ${result.sentences} zdań, śr. ${result.meanSentence.toFixed(1)}); słówka w paśmie ${pct(result.items.band)}, ponad ${pct(result.items.above)}`;
  return { ok: result.ok, summary, details: [...result.issues, ...(result.hard.length ? [`najczęstsze > ${result.level}: ${result.hard.join(", ")}`] : [])] };
}

export type SolveSummary = { solved: number; agreedFirst: number; rewritten: number; dropped: number; stillDisputed: string[]; isSolverDown: boolean };

export function checkC(summary: SolveSummary): CheckResult {
  if (summary.isSolverDown) return { ok: false, summary: "rozwiązujący model nie odpowiedział", details: [] };
  const text = `${summary.agreedFirst}/${summary.solved} zgodnych za 1. razem; przepisane ${summary.rewritten}, usunięte ${summary.dropped}`;
  return { ok: summary.stillDisputed.length === 0, summary: text, details: summary.stillDisputed };
}

export function checkD(rounds: readonly PlayableRound[], issues: readonly string[]): CheckResult {
  return { ok: issues.length === 0, summary: rounds.map((round) => `${round.game} ${round.size}`).join(", "), details: [...issues] };
}

export function skipped(reason: string): CheckResult {
  return { ok: false, summary: reason, details: [] };
}

export function emptyChecks(reason: string): Checks {
  return { A: skipped(reason), B: skipped(reason), C: skipped(reason), D: skipped(reason) };
}

/** The report as the database stores it (`lessons.prep_report`): the reviewer is always named. */
export function toDbReport(raw: unknown): DbPrepReport {
  const report = prepReportShape.parse(raw);
  return { ...report, models: { ...report.models, reviewer: report.models.reviewer ?? "brak" } };
}
