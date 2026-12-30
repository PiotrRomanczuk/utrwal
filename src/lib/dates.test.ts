import { describe, expect, it } from "vitest";
import { addDays, daysUntilLabel, formatDayMonth, formatFullDate, formatLongDate, todayIso, weekdayShort } from "./dates";

describe("dates", () => {
  it("formats lesson dates the Polish way", () => {
    expect(formatDayMonth("2026-09-30")).toBe("30.09");
    expect(formatFullDate("2026-09-30")).toBe("30.09.2026");
    expect(formatLongDate("2026-09-30")).toBe("Środa, 30 września");
    expect(weekdayShort("2026-09-30")).toBe("śr");
  });

  it("uses the Warsaw calendar day even late in the evening UTC", () => {
    expect(todayIso(new Date("2026-09-30T22:30:00Z"))).toBe("2026-10-01");
  });

  it("counts days to a date", () => {
    const now = new Date("2026-09-30T12:00:00Z");
    expect(daysUntilLabel("2026-10-09", now)).toBe("za 9 dni");
    expect(daysUntilLabel("2026-10-01", now)).toBe("jutro");
    expect(daysUntilLabel("2026-09-30", now)).toBe("dziś");
    expect(daysUntilLabel("2026-09-01", now)).toBe("minęło");
  });
});

describe("addDays", () => {
  it("moves across month and year boundaries", () => {
    expect(addDays("2026-10-09", -6)).toBe("2026-10-03");
    expect(addDays("2026-10-02", -6)).toBe("2026-09-26");
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
  });
});
