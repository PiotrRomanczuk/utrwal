import { describe, expect, it } from "vitest";
import { fromWarsawLocal, nextFreeSlot, toWarsawLocal } from "./schedule";

describe("social schedule", () => {
  it("reads Warsaw wall-clock time in summer and winter", () => {
    expect(fromWarsawLocal("2026-10-12T18:00").toISOString()).toBe("2026-10-12T16:00:00.000Z");
    expect(fromWarsawLocal("2026-12-01T18:00").toISOString()).toBe("2026-12-01T17:00:00.000Z");
    expect(toWarsawLocal(new Date("2026-12-01T17:00:00Z"))).toBe("2026-12-01T18:00");
  });

  it("handles the day the clocks go back", () => {
    expect(fromWarsawLocal("2026-10-25T18:00").toISOString()).toBe("2026-10-25T17:00:00.000Z");
  });

  it("picks 18:00 on the first free day from tomorrow", () => {
    const now = new Date("2026-10-11T20:00:00Z");
    expect(toWarsawLocal(nextFreeSlot([], now))).toBe("2026-10-12T18:00");
    const taken = [fromWarsawLocal("2026-10-12T18:00"), fromWarsawLocal("2026-10-13T09:00")];
    expect(toWarsawLocal(nextFreeSlot(taken, now))).toBe("2026-10-14T18:00");
  });

  it("uses the Warsaw date late in the evening", () => {
    // 23:30 UTC on the 11th is already the 12th in Warsaw, so tomorrow is the 13th.
    expect(toWarsawLocal(nextFreeSlot([], new Date("2026-10-11T23:30:00Z")))).toBe("2026-10-13T18:00");
  });
});
