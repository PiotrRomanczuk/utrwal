import { describe, expect, it } from "vitest";
import type { Question } from "../types";
import { firstLetterTile, gapHint, verbHint } from "./hints";

const exercise = (type: Question["type"], prompt: string, answer: string): Question => ({
  id: "e1",
  type,
  prompt,
  answers: [answer],
  explanation: "",
  context: null,
});

describe("hints", () => {
  it("gives the first letter and the length of a gap, not the word", () => {
    expect(gapHint(exercise("gap", "The fence ___ the thieves.", "deterred"))).toBe("Zaczyna się na d…, 8 liter");
    expect(gapHint(exercise("gap", "She ___ play tennis.", "used to"))).toBe("Zaczyna się na u…, 2 słowa, 6 liter");
  });

  it("says how many words of a sentence to change", () => {
    expect(gapHint(exercise("fix", "I killed two birds by one stone.", "I killed two birds with one stone."))).toBe("Zmień 1 słowo");
    expect(gapHint(exercise("fix", "She have went home.", "She has gone home."))).toBe("Zmień 2 słowa");
  });

  it("gives the first letter of each verb form", () => {
    expect(verbHint({ past: "brought", pastParticiple: "brought" })).toBe("II forma: b…, III forma: b…");
    expect(verbHint({ past: "was/were", pastParticiple: "been" })).toBe("II forma: w…, III forma: b…");
  });

  it("finds the tile with the first letter", () => {
    expect(firstLetterTile(["t", "a", "b", "c", "h"], "batch")).toBe(2);
    expect(firstLetterTile(["x"], "batch")).toBe(-1);
  });
});
