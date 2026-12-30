import { describe, expect, it } from "vitest";
import { parseClientStat, rangeStart, statDay } from "./events";

describe("parseClientStat", () => {
  it("accepts a browser event with a plain detail", () => {
    expect(parseClientStat("share", "test")).toEqual({ event: "share", detail: "test" });
    expect(parseClientStat("test_start")).toEqual({ event: "test_start", detail: "" });
  });

  it("drops events the browser may not report and odd details", () => {
    expect(parseClientStat("subscribe")).toBeNull();
    expect(parseClientStat("test_finish", "C1")).toBeNull();
    expect(parseClientStat("share", "<b>")).toBeNull();
    expect(parseClientStat("whatever")).toBeNull();
  });
});

describe("statDay", () => {
  it("uses the Polish calendar day", () => {
    expect(statDay(new Date("2026-10-27T23:30:00Z"))).toBe("2026-10-28");
    expect(statDay(new Date("2026-10-27T10:00:00Z"))).toBe("2026-10-27");
  });
});

describe("rangeStart", () => {
  it("counts today as the first of the days", () => {
    const now = new Date("2026-10-27T10:00:00Z");
    expect(rangeStart(1, now)).toBe("2026-10-27");
    expect(rangeStart(7, now)).toBe("2026-10-21");
  });
});
