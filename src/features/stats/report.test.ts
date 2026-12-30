import { describe, expect, it } from "vitest";
import { buildReport, rate } from "./report";

const rows = [
  { event: "campaign_visit", detail: "", utmSource: "instagram", count: 40 },
  { event: "test_start", detail: "", utmSource: "instagram", count: 20 },
  { event: "test_finish", detail: "A2", utmSource: "instagram", count: 9 },
  { event: "test_finish", detail: "B1", utmSource: "instagram", count: 6 },
  { event: "subscribe", detail: "placement", utmSource: "instagram", count: 4 },
  { event: "test_start", detail: "", utmSource: "", count: 30 },
  { event: "test_finish", detail: "A2", utmSource: "", count: 10 },
  { event: "test_finish", detail: "start", utmSource: "", count: 2 },
  { event: "subscribe", detail: "home", utmSource: "", count: 1 },
  { event: "share", detail: "result", utmSource: "", count: 3 },
  { event: "share", detail: "parent", utmSource: "instagram", count: 1 },
];

describe("buildReport", () => {
  const report = buildReport(rows);

  it("sums the funnel per source, the busiest first, with a total", () => {
    expect(report.funnel).toEqual([
      { source: "bez kampanii", campaign_visit: 0, test_start: 30, test_finish: 12, subscribe: 1 },
      { source: "instagram", campaign_visit: 40, test_start: 20, test_finish: 15, subscribe: 4 },
    ]);
    expect(report.total).toEqual({ source: "razem", campaign_visit: 40, test_start: 50, test_finish: 27, subscribe: 5 });
  });

  it("spreads finished tests over levels in CEFR order across sources", () => {
    expect(report.levels).toEqual([
      { level: "start", count: 2 },
      { level: "A2", count: 19 },
      { level: "B1", count: 6 },
    ]);
  });

  it("counts shares by place", () => {
    expect(report.shares).toEqual([
      { detail: "result", count: 3 },
      { detail: "parent", count: 1 },
    ]);
  });

  it("is empty without rows", () => {
    expect(buildReport([]).funnel).toEqual([]);
  });
});

describe("rate", () => {
  it("rounds a step against the one before", () => {
    expect(rate(15, 20)).toBe("75%");
    expect(rate(3, 0)).toBe("—");
  });
});
