import { describe, expect, it } from "vitest";
import { dueAfter, isDue, MAX_BOX, nextBox, scheduleAfterAnswer } from "./leitner";

const now = new Date("2026-09-30T10:00:00Z");

describe("leitner", () => {
  it("moves up one box on a correct answer and caps at the last box", () => {
    expect(nextBox(1, true)).toBe(2);
    expect(nextBox(MAX_BOX, true)).toBe(MAX_BOX);
  });

  it("drops back to box 1 on a mistake", () => {
    expect(nextBox(4, false)).toBe(1);
  });

  it("schedules longer gaps for higher boxes", () => {
    expect(dueAfter(1, now).toISOString()).toBe("2026-10-01T10:00:00.000Z");
    expect(dueAfter(5, now).toISOString()).toBe("2026-10-14T10:00:00.000Z");
  });

  it("keeps the box and brings a hinted correct answer back tomorrow", () => {
    const hinted = scheduleAfterAnswer(3, { isCorrect: true, usedHint: true }, now);
    expect(hinted.box).toBe(3);
    expect(hinted.dueAt.toISOString()).toBe("2026-10-01T10:00:00.000Z");
  });

  it("schedules unhinted answers like before, and a hinted mistake still drops to box 1", () => {
    expect(scheduleAfterAnswer(3, { isCorrect: true }, now)).toEqual({ box: 4, dueAt: dueAfter(4, now) });
    expect(scheduleAfterAnswer(3, { isCorrect: false, usedHint: true }, now)).toEqual({ box: 1, dueAt: dueAfter(1, now) });
    expect(scheduleAfterAnswer(0, { isCorrect: true, usedHint: true }, now).box).toBe(1);
  });

  it("treats unseen items as due", () => {
    expect(isDue(undefined, now)).toBe(true);
    expect(isDue({ box: 2, dueAt: new Date("2026-10-02T00:00:00Z") }, now)).toBe(false);
    expect(isDue({ box: 2, dueAt: new Date("2026-09-29T00:00:00Z") }, now)).toBe(true);
  });
});
