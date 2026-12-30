import { describe, expect, it } from "vitest";
import { buildBriefs, nextWords, type Material } from "./briefs";

const material: Material = {
  corrections: ["**has**, nie ~~have~~"],
  sentences: [
    { type: "gap", prompt: "The ring is more accurate than its ___.", answers: ["predecessor"], explanation: null },
    { type: "fix", prompt: "She have a dog.", answers: ["She has a dog."] },
  ],
  alreadyCovered: [],
};

describe("social briefs", () => {
  it("cycles through the kinds and skips kinds without material", () => {
    const briefs = buildBriefs(["word", "mistake", "quiz"], 5, material, new Set(), 3);
    expect(briefs.map((brief) => brief.kind)).toEqual(["word", "mistake", "quiz", "word", "mistake"]);
    expect(briefs[1]).toEqual({ kind: "mistake", correction: "~~She have a dog.~~ → **She has a dog.**" });
    expect(briefs[2]).toMatchObject({ prompt: "The ring is more accurate than its ___.", answer: "predecessor" });
  });

  it("never repeats a word inside a batch or from the used list", () => {
    const used = new Set(["environment", "species"]);
    const briefs = buildBriefs(["word"], 4, material, used, 11);
    const words = briefs.flatMap((brief) => (brief.kind === "word" ? brief.words : []));
    expect(new Set(words).size).toBe(12);
    expect(words).not.toContain("environment");
    expect(nextWords(new Set(words), 3, 1)).toHaveLength(3);
  });

  it("is reproducible for the same seed", () => {
    expect(buildBriefs(["word"], 2, material, new Set(), 5)).toEqual(buildBriefs(["word"], 2, material, new Set(), 5));
  });
});
