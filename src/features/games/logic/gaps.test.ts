import { describe, expect, it } from "vitest";
import { createRng } from "@/lib/shuffle";
import { pickGapRound } from "./gaps";

const exercises = Array.from({ length: 19 }, (_, index) => ({ id: `e${index}` }));

describe("gap round", () => {
  it("always includes exercises the student has not solved yet", () => {
    const solved = new Set(exercises.slice(0, 15).map((exercise) => exercise.id));
    for (let seed = 1; seed <= 50; seed += 1) {
      const ids = pickGapRound(exercises, solved, 10, createRng(seed)).map((exercise) => exercise.id);
      expect(ids).toHaveLength(10);
      expect(ids).toEqual(expect.arrayContaining(["e15", "e16", "e17", "e18"]));
    }
  });

  it("fills the round with solved exercises when fewer are open", () => {
    const round = pickGapRound(exercises.slice(0, 5), new Set(["e0", "e1", "e2", "e3", "e4"]), 10, createRng(3));
    expect(round.map((exercise) => exercise.id).sort()).toEqual(["e0", "e1", "e2", "e3", "e4"]);
  });

  it("keeps the round size when more exercises are open than fit", () => {
    expect(pickGapRound(exercises, new Set(), 10, createRng(7))).toHaveLength(10);
  });
});
