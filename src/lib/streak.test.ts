import { describe, expect, it } from "vitest";
import { streakLength } from "./streak";

describe("streakLength", () => {
  it("counts consecutive days ending today", () => {
    expect(streakLength(["2026-10-09", "2026-10-08", "2026-10-07", "2026-10-01"], "2026-10-09")).toBe(3);
  });

  it("keeps a streak that ended yesterday alive", () => {
    expect(streakLength(["2026-10-08", "2026-10-07"], "2026-10-09")).toBe(2);
  });

  it("is zero after a missed day or with no practice", () => {
    expect(streakLength(["2026-10-07"], "2026-10-09")).toBe(0);
    expect(streakLength([], "2026-10-09")).toBe(0);
  });

  it("crosses month boundaries", () => {
    expect(streakLength(["2026-10-01", "2026-09-30"], "2026-10-01")).toBe(2);
  });
});
