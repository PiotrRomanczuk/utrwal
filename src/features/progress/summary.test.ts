import { describe, expect, it } from "vitest";
import { fillDays } from "./days";
import { firstRange, formatRange, summarize, weekdayTick } from "./summary";

const days = fillDays([{ date: "2026-12-18", good: 2, review: 2 }, { date: "2026-12-29", good: 6, review: 0 }], "2026-12-30");

describe("progress summary", () => {
  it("averages over days with practice only", () => {
    expect(summarize(days)).toEqual({ good: 8, total: 10, activeDays: 2, average: 5, percent: 80 });
  });

  it("does not divide by zero in an empty week", () => {
    expect(summarize(fillDays([], "2026-12-30"))).toEqual({ good: 0, total: 0, activeDays: 0, average: 0, percent: 0 });
  });

  it("opens on the week, or on two weeks when the last one is empty", () => {
    expect(firstRange(days)).toBe(7);
    expect(firstRange(fillDays([{ date: "2026-12-18", good: 1, review: 0 }], "2026-12-30"))).toBe(14);
  });

  it("labels days and ranges", () => {
    expect([weekdayTick("2026-12-30"), weekdayTick("2026-12-27")]).toEqual(["śr", "nd"]);
    expect(formatRange(days)).toMatch(/^17\s?–\s?30 gru 2026$/);
  });

  it("writes ranges across months and years without Intl", () => {
    const range = (from: string, to: string) => formatRange([from, to].map((date) => ({ date, good: 0, review: 0 })));
    expect(range("2026-11-28", "2026-12-04")).toBe("28 lis – 4 gru 2026");
    expect(range("2026-12-29", "2027-01-04")).toBe("29 gru 2026 – 4 sty 2027");
    expect(range("2026-12-30", "2026-12-30")).toBe("30 gru 2026");
  });
});
