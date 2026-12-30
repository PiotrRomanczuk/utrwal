import { describe, expect, it } from "vitest";
import { seedResetBlocker, seedVerbsBlocker } from "./seed-guard";

const lesson = (lessonDate: string, title: string) => ({ lessonDate, title });
const A = lesson("2026-09-23", "Weather");
const B = lesson("2026-09-30", "Kitchen");
const SEED = [A, B];

describe("seedResetBlocker", () => {
  it.each([
    ["no lessons yet", []],
    ["the seed's own lessons", [B, A]],
    ["one of the seed's lessons", [A]],
  ])("lets the seed run with %s", (_name, existing) => {
    expect(seedResetBlocker(existing, SEED)).toBeNull();
  });

  it("stops on a lesson from a date the seed does not create", () => {
    expect(seedResetBlocker([...SEED, lesson("2026-11-18", "x"), lesson("2026-10-07", "y"), lesson("2026-11-18", "x")], SEED)).toBe(
      'lessons the seed does not create: 2026-10-07 "y", 2026-11-18 "x"',
    );
  });

  it("stops on a lesson in a seed date with different content", () => {
    expect(seedResetBlocker([lesson("2026-09-23", "Inna lekcja"), B], SEED)).toBe(
      'lessons the seed does not create: 2026-09-23 "Inna lekcja"',
    );
  });

  it("stops when there are more lessons than the seed creates, even on its dates", () => {
    expect(seedResetBlocker([...SEED, A], SEED)).toBe("3 lessons, while the seed creates only 2");
  });
});

describe("seedVerbsBlocker", () => {
  it("lets the seed run when only the seed's own student has progress", () => {
    expect(seedVerbsBlocker(0)).toBeNull();
  });

  it("stops when another student has progress or attempts on the shared verbs", () => {
    expect(seedVerbsBlocker(7)).toContain("7 progress/attempt rows of other students");
  });
});
