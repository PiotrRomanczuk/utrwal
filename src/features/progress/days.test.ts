import { describe, expect, it } from "vitest";
import { fillDays, lastDays } from "./days";

describe("lastDays", () => {
  it("ends today and crosses the year", () => {
    const days = lastDays("2027-01-02");
    expect([days.length, days[0], days.at(-1)]).toEqual([14, "2026-12-20", "2027-01-02"]);
  });

  it("does not skip or repeat a day when the clocks change", () => {
    expect(new Set(lastDays("2026-10-30")).size).toBe(14);
    expect(lastDays("2026-10-26", 3)).toEqual(["2026-10-24", "2026-10-25", "2026-10-26"]);
  });
});

describe("fillDays", () => {
  it("keeps days without practice as zeros and drops days outside the window", () => {
    const days = fillDays([{ date: "2026-12-29", good: 3, review: 1 }, { date: "2026-12-01", good: 9, review: 9 }], "2026-12-30");
    expect(days.at(-2)).toEqual({ date: "2026-12-29", good: 3, review: 1 });
    expect(days.at(-1)).toEqual({ date: "2026-12-30", good: 0, review: 0 });
    expect(days.reduce((sum, day) => sum + day.good, 0)).toBe(3);
  });
});
