import { describe, expect, it } from "vitest";
import { createRng } from "@/lib/shuffle";
import { buildCardRound, buildQuestionRound, PAIRS, roundLength } from "../rounds";
import { gameFor, gamesFor } from "../subject";
import { ENGLISH, toCards } from "./english";
import { GENERAL } from "./general";
import { EXAM, TERMS } from "./general.fixtures";

const options = () => ({ size: 10, rng: createRng(1) });

describe("rounds from a topic that is not a language", () => {
  it("builds every card game", () => {
    expect(roundLength(buildCardRound("fiszki", TERMS, options()))).toBe(TERMS.length);
    expect(roundLength(buildCardRound("quiz", TERMS, options()))).toBe(TERMS.length);
    expect(roundLength(buildCardRound("dopasowywanie", TERMS, options()))).toBe(PAIRS);
    expect(roundLength(buildCardRound("memory", TERMS, options()))).toBe(PAIRS);
  });

  it("asks only the picked cards but takes wrong options from all of them", () => {
    const round = buildCardRound("quiz", TERMS, { ...options(), isPicked: (id) => id === "t1" });
    expect(round.game === "quiz" && round.questions.map((question) => [question.itemId, question.options.length])).toEqual([["t1", 4]]);
  });

  it("spells single terms with Polish letters and skips phrases and terms with digits", () => {
    const withCode = [...TERMS, { ...TERMS[0], id: "iso", front: "ISO9001" }];
    const round = buildCardRound("pisownia", withCode, { ...options(), size: 20 });
    const answers = round.game === "pisownia" ? round.questions.map((question) => question.answer) : [];
    expect(answers.sort()).toEqual(["Etap", "Korzyść", "Produkt", "Ryzyko", "Tolerancja"]);
  });

  it("gives questions without a text one by one, up to the round's limit", () => {
    const many = Array.from({ length: 45 }, (_, index) => ({ ...EXAM[0], id: `m${index}` }));
    const round = buildQuestionRound("prawda-falsz", many, { size: 10 });
    expect(roundLength(round)).toBe(20);
  });
});

describe("games of a topic", () => {
  it("offers a general topic no language games and names the test questions its own way", () => {
    const slugs = gamesFor(GENERAL).map((game) => game.slug);
    expect(slugs).toEqual(["fiszki", "quiz", "dopasowywanie", "memory", "luki", "pisownia", "prawda-falsz", "sortowanie", "kolejnosc"]);
    expect(gameFor(GENERAL, "prawda-falsz").name).toBe("Pytania testowe");
  });

  it("leaves dictation out when the topic has no voice", () => {
    expect(gamesFor({ ...ENGLISH, speechLang: null }).some((game) => game.slug === "dyktando")).toBe(false);
    expect(gamesFor(ENGLISH)).toHaveLength(ENGLISH.games.length);
  });
});

describe("English adapter", () => {
  const row = { lessonId: "l1", example: "Can I borrow it?", ipa: "/ˈbɒrəʊ/", past: null, pastParticiple: null };

  it("turns vocabulary into cards and leaves irregular verbs to their own game", () => {
    const cards = toCards([
      { ...row, id: "1", kind: "word", en: "borrow", pl: "pożyczyć" },
      { ...row, id: "2", kind: "idiom", en: "nail it", pl: "zrobić perfekcyjnie" },
      { ...row, id: "3", kind: "irregular_verb", en: "buy", pl: "kupować", past: "bought", pastParticiple: "bought" },
    ]);
    expect(cards.map((card) => [card.id, card.label, card.isSpellable])).toEqual([["1", "Słówko", true], ["2", "Wyrażenie", false]]);
    expect(cards[0]).toMatchObject({ group: "l1", front: "borrow", back: "pożyczyć", example: "Can I borrow it?", note: "/ˈbɒrəʊ/" });
  });
});
