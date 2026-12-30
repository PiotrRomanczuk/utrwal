import { describe, expect, it } from "vitest";
import { failedCheckSummaries, isLessonReady, parsePrepReport, type PrepReport } from "./prep-report";

const green = { ok: true, summary: "ok", details: [] };
const report: PrepReport = {
  generatedAt: "2026-10-22T02:10:00Z",
  models: { writer: "qwen3:14b", solver: "gemma3:12b", reviewer: "claude" },
  attempts: 2,
  checks: { A: green, B: green, C: green, D: green },
};

describe("prep report", () => {
  it("is ready only with status ready and all four checks green", () => {
    expect(isLessonReady({ prepStatus: "ready", prepReport: report })).toBe(true);
    expect(isLessonReady({ prepStatus: "generating", prepReport: report })).toBe(false);
    const red = { ...report, checks: { ...report.checks, B: { ok: false, summary: "zgodność 82%", details: [] } } };
    expect(isLessonReady({ prepStatus: "ready", prepReport: red })).toBe(false);
    expect(isLessonReady({ prepStatus: "ready", prepReport: null })).toBe(false);
  });

  it("lists red checks in A–D order and tolerates junk", () => {
    const red = {
      ...report,
      checks: { ...report.checks, D: { ok: false, summary: "brak rund Memory", details: [] }, A: { ok: false, summary: "plan 55 min", details: ["etap 3"] } },
    };
    expect(failedCheckSummaries(red)).toEqual(["A: plan 55 min", "D: brak rund Memory"]);
    expect(failedCheckSummaries({ hello: 1 })).toEqual([]);
    expect(parsePrepReport("nope")).toBeNull();
  });

  it("defaults missing details to an empty list", () => {
    const { checks } = report;
    const parsed = parsePrepReport({ ...report, checks: { ...checks, A: { ok: true, summary: "0 ostrzeżeń" } } });
    expect(parsed?.checks.A.details).toEqual([]);
  });
});
