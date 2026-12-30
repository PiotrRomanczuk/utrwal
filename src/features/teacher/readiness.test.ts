import { describe, expect, it } from "vitest";
import type { PrepReport } from "@/features/lessons/prep-report";
import { lessonReadiness, type UpcomingLesson } from "./readiness";

const now = new Date("2026-10-26T18:00:00Z"); // Monday evening
const green = { ok: true, summary: "ok", details: [] };
const report: PrepReport = { generatedAt: "2026-10-22T02:00:00Z", models: { writer: "w", solver: "s", reviewer: "r" }, attempts: 1, checks: { A: green, B: green, C: green, D: green } };
const lesson: UpcomingLesson = { id: "l1", title: "Past Simple", isPublished: false, prepStatus: "ready", prepReport: report, hasPlan: true, exercises: 12, items: 10 };

describe("lessonReadiness", () => {
  it("is green when the lesson passed A–D", () => {
    expect(lessonReadiness("2026-10-28", lesson, now).tone).toBe("ready");
  });

  it("is amber while generating or when there is still time", () => {
    expect(lessonReadiness("2026-10-28", { ...lesson, prepStatus: "generating" }, now)).toMatchObject({ tone: "pending", label: "Przygotowuje się" });
    expect(lessonReadiness("2026-11-04", null, now)).toMatchObject({ tone: "pending", label: "Przygotuje się w nocy", reasons: [] });
  });

  it("is red two days before with no draft or with failed checks, and names the failures", () => {
    expect(lessonReadiness("2026-10-28", null, now)).toMatchObject({ tone: "alarm", label: "Brak lekcji", reasons: ["brak szkicu na ten dzień"] });
    const failed = { ...lesson, prepStatus: "failed" as const, prepReport: { ...report, checks: { ...report.checks, B: { ok: false, summary: "zgodność 81%", details: [] } } } };
    expect(lessonReadiness("2026-10-28", failed, now)).toMatchObject({ tone: "alarm", reasons: ["B: zgodność 81%"] });
    expect(lessonReadiness("2026-10-28", { ...lesson, prepStatus: "none", prepReport: null }, now).tone).toBe("alarm");
  });

  it("counts exactly five days as close", () => {
    expect(lessonReadiness("2026-10-31", null, now).tone).toBe("alarm");
    expect(lessonReadiness("2026-11-01", null, now).tone).toBe("pending");
  });
});
