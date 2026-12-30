import { describe, expect, it } from "vitest";
import { createRng } from "@/lib/shuffle";
import type { Question } from "../types";
import { buildOrderRound, isInPlace, isOrderable, isOrderCorrect, moveTo, numbered } from "./order";

const question = (answers: string[]): Question => ({ id: "q", type: "order", prompt: "Tea", answers, explanation: "", context: null });

describe("order of steps", () => {
  it("never starts from the right order", () => {
    for (let seed = 0; seed < 60; seed += 1) {
      const [{ steps, start }] = buildOrderRound([question(["boil", "pour", "wait"])], 10, createRng(seed));
      expect(isOrderCorrect(steps, start)).toBe(false);
      expect([...start].sort()).toEqual([0, 1, 2]);
    }
  });

  it("takes lists of three to nine steps", () => {
    expect([2, 3, 9, 10].map((count) => isOrderable(question(Array.from({ length: count }, (_, index) => `s${index}`))))).toEqual([false, true, true, false]);
  });

  it("accepts either order of two steps that read the same", () => {
    const steps = ["stir", "taste", "stir"];
    expect(isOrderCorrect(steps, [2, 1, 0])).toBe(true);
    expect(isInPlace(steps, [1, 0, 2], 0)).toBe(false);
  });

  it("moves a step up and down", () => {
    expect(moveTo(["a", "b", "c", "d"], 3, 0)).toEqual(["d", "a", "b", "c"]);
    expect(moveTo(["a", "b", "c", "d"], 0, 2)).toEqual(["b", "c", "a", "d"]);
  });

  it("writes the order in one line", () => {
    expect(numbered(["boil", "pour"])).toBe("1. boil 2. pour");
  });
});
