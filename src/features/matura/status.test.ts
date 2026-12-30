import { describe, expect, it } from "vitest";
import { effectiveStatus, unitStats, type AttemptFact } from "./status";

const facts = (pattern: string, day: string, format = "transform"): AttemptFact[] =>
  [...pattern].map((mark) => ({ isPassing: mark === "1", day, format }));

describe("effectiveStatus", () => {
  it("keeps the teacher's status until the student practises", () => {
    expect(effectiveStatus("lesson", unitStats([]), 2)).toBe("lesson");
    expect(effectiveStatus("new", unitStats(facts("10", "2026-10-15")), 2)).toBe("practice");
  });

  it("needs a week between sessions and two formats to count as mastered", () => {
    const oneDay = unitStats(facts("11111111", "2026-10-15"));
    expect(effectiveStatus("practice", oneDay, 2)).toBe("practice");
    const twoWeeksOneFormat = unitStats([...facts("1111", "2026-10-15"), ...facts("1111", "2026-10-23")]);
    expect(effectiveStatus("practice", twoWeeksOneFormat, 2)).toBe("practice");
    const mastered = unitStats([...facts("1111", "2026-10-15"), ...facts("1111", "2026-10-23", "gramm")]);
    expect(effectiveStatus("practice", mastered, 2)).toBe("mastered");
  });

  it("sends a mastered unit back to review when recent answers drop below 70%", () => {
    const slipping = unitStats([...facts("111111", "2026-10-15"), ...facts("0000011", "2026-11-02")]);
    expect(effectiveStatus("mastered", slipping, 1)).toBe("review");
  });
});
