import { describe, expect, it } from "vitest";
import { createRng } from "@/lib/shuffle";
import { toCards, type EnglishItem } from "../subjects/english";
import { buildSpellingRound, lettersOnly, MAX_LENGTH, scramble } from "./spelling";

function word(en: string, pl: string): EnglishItem {
  return { id: en, kind: "word", en, pl, example: null, ipa: null, past: null, pastParticiple: null };
}

const words = ["batch", "burst", "edible", "reliable", "crops"].map((en) => word(en, `pl: ${en}`));
const buy: EnglishItem = { ...word("buy", "kupować"), kind: "irregular_verb", past: "bought", pastParticiple: "bought" };

describe("spelling", () => {
  it("scrambles letters without losing any", () => {
    const tiles = scramble("reliable", createRng(7));
    expect(tiles.join("")).not.toBe("reliable");
    expect([...tiles].sort().join("")).toBe([..."reliable"].sort().join(""));
  });

  it("leaves spaces and hyphens out of the tiles", () => {
    expect(lettersOnly("crumb-free")).toBe("crumbfree");
    expect(scramble("taste buds", createRng(8))).toHaveLength(9);
  });

  it("uses single words only, not phrases, idioms or verbs", () => {
    const idiom: EnglishItem = { ...word("nail it", "zrobić perfekcyjnie"), kind: "idiom" };
    const phrase = word("taste buds", "kubki smakowe");
    const round = buildSpellingRound(toCards([idiom, buy, phrase, ...words]), 10, createRng(9));
    expect(round.map((question) => question.answer).sort()).toEqual(["batch", "burst", "crops", "edible", "reliable"]);
  });

  it("keeps words longer than ten letters out of the tiles", () => {
    const long = [word("electromyography", "elektromiografia"), word("predecessor", "poprzednik"), word("refinement", "udoskonalenie")];
    const answers = buildSpellingRound(toCards([...long, ...words]), 20, createRng(12)).map((question) => question.answer);
    expect(MAX_LENGTH).toBe(10);
    expect(answers).not.toContain("electromyography");
    expect(answers).not.toContain("predecessor");
    expect(answers).toContain("refinement");
  });
});
