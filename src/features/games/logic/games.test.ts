import { describe, expect, it } from "vitest";
import { createRng } from "@/lib/shuffle";
import { toCards, type EnglishItem } from "../subjects/english";
import { pickFlashcards } from "./flashcards";
import { buildMatchRound, buildMemoryDeck } from "./pairs";
import { buildQuizRound, QUIZ_OPTIONS } from "./quiz";
import { buildDictationRound } from "./dictation";
import { buildVerbRound, buildScopedVerbRound, buildVerbRoundPreferring, checkVerb } from "./verbs";

function word(en: string, pl: string): EnglishItem {
  return { id: en, kind: "word", en, pl, example: null, ipa: null, past: null, pastParticiple: null };
}

const words = [
  word("batch", "partia"),
  word("burst", "pękać"),
  word("edible", "jadalny"),
  word("reliable", "niezawodny"),
  word("crops", "uprawy"),
  word("taste buds", "kubki smakowe"),
];

const buy: EnglishItem = { ...word("buy", "kupować"), kind: "irregular_verb", past: "bought", pastParticiple: "bought" };

describe("quiz", () => {
  it("gives every question four distinct options including the right one", () => {
    const round = buildQuizRound(toCards(words), 5, createRng(1));
    expect(round).toHaveLength(5);
    for (const question of round) {
      expect(question.options).toHaveLength(QUIZ_OPTIONS);
      expect(new Set(question.options).size).toBe(QUIZ_OPTIONS);
      expect(question.options).toContain(question.correct);
    }
  });

  it("prefers distractors of the same kind as the asked item", () => {
    const idioms = ["nail it", "cut the mustard", "a hard nut to crack", "as cool as a cucumber"].map(
      (en): EnglishItem => ({ ...word(en, `pl: ${en}`), kind: "idiom" }),
    );
    const all = [...words, ...idioms];
    for (const question of buildQuizRound(toCards(all), all.length, createRng(11))) {
      const kind = all.find((item) => item.id === question.itemId)?.kind;
      const pool = all.filter((item) => item.kind === kind).flatMap((item) => [item.en, item.pl]);
      expect(question.options.every((option) => pool.includes(option))).toBe(true);
    }
  });

  it("prefers distractors from the same lesson when there are enough", () => {
    const today = words.slice(0, 4).map((item) => ({ ...item, lessonId: "today" }));
    const earlier = ["device", "signal", "charge", "option", "crash"].map((en) => ({ ...word(en, `pl: ${en}`), lessonId: "earlier" }));
    const all = [...today, ...earlier];
    for (const question of buildQuizRound(toCards(all), all.length, createRng(5))) {
      const asked = all.find((item) => item.id === question.itemId);
      const pool = all.filter((item) => item.lessonId === asked?.lessonId).flatMap((item) => [item.en, item.pl]);
      expect(question.options.every((option) => pool.includes(option))).toBe(true);
    }
  });

  it("explains every wrong option with its other-language side", () => {
    for (const question of buildQuizRound(toCards(words), 5, createRng(3))) {
      expect(question.glossary.map((entry) => entry.option)).toEqual(question.options.filter((option) => option !== question.correct));
      for (const { option, meaning } of question.glossary) {
        const source = words.find((item) => item.en === option || item.pl === option);
        expect(meaning).toBe(question.direction === "front-back" ? source?.en : source?.pl);
      }
    }
  });

  it("asks each item at most once and needs four items", () => {
    const round = buildQuizRound(toCards(words), 10, createRng(2));
    expect(new Set(round.map((question) => question.itemId)).size).toBe(words.length);
    expect(buildQuizRound(toCards(words.slice(0, 3)), 5)).toEqual([]);
  });
});

describe("flashcards", () => {
  it("puts due items before items scheduled for later", () => {
    const now = new Date("2026-09-30T10:00:00Z");
    const later = new Date("2026-10-05T10:00:00Z");
    const progress = new Map(words.slice(0, 4).map((item) => [item.id, { box: 3, dueAt: later }]));
    const picked = pickFlashcards(toCards(words), progress, now, 3, createRng(3));
    expect(picked.slice(0, 2).map((item) => item.id).sort()).toEqual(["crops", "taste buds"]);
  });
});

describe("pairs", () => {
  it("builds a match round with the same items on both sides", () => {
    const round = buildMatchRound(toCards(words), 4, createRng(4));
    expect(round.left).toHaveLength(4);
    expect(round.left.map((entry) => entry.itemId).sort()).toEqual(round.right.map((entry) => entry.itemId).sort());
  });

  it("skips items that would make a pair ambiguous", () => {
    const round = buildMatchRound(toCards([...words, word("dependable", "niezawodny")]), 10, createRng(5));
    expect(round.right.filter((entry) => entry.text === "niezawodny")).toHaveLength(1);
  });

  it("builds a memory deck with two cards per item", () => {
    const deck = buildMemoryDeck(toCards(words), 3, createRng(6));
    expect(deck).toHaveLength(6);
    expect(new Set(deck.map((card) => card.itemId)).size).toBe(3);
  });
});

describe("dictation", () => {
  it("reads words and phrases but skips verbs and unspeakable patterns", () => {
    const pattern: EnglishItem = { ...word("either … or", "albo … albo"), kind: "idiom" };
    const round = buildDictationRound(toCards([...words, buy, pattern]), 20, createRng(1));
    expect(round.map((question) => question.answer).sort()).toEqual(words.map((item) => item.en).sort());
    expect(round[0].hint).toBe(words.find((item) => item.en === round[0].answer)?.pl);
  });
});

describe("verbs", () => {
  it("checks both forms separately", () => {
    const [question] = buildVerbRound([buy, ...words], 5, createRng(10));
    expect(question.base).toBe("buy");
    expect(checkVerb(question, "Bought", " bought ").isCorrect).toBe(true);
    expect(checkVerb(question, "brought", "bought")).toEqual({
      isPastCorrect: false,
      isParticipleCorrect: true,
      isCorrect: false,
    });
  });

  it("puts the lesson's own verbs in the round before the shared deck", () => {
    const verb = (en: string, past: string): EnglishItem => ({ ...word(en, en), kind: "irregular_verb", past, pastParticiple: past });
    const own = [verb("feed", "fed"), verb("bring", "brought")];
    const shared = [verb("bring", "brought"), ...["go", "see", "fly", "give", "teach"].map((en) => verb(en, `${en}x`))];
    const round = buildVerbRoundPreferring(own, shared, 4, createRng(3));
    const bases = round.map((question) => question.base);
    expect(bases).toHaveLength(4);
    expect(bases).toEqual(expect.arrayContaining(["feed", "bring"]));
    expect(bases.filter((base) => base === "bring")).toHaveLength(1);
  });

  describe("buildScopedVerbRound", () => {
    const verb = (en: string): EnglishItem => ({ ...word(en, en), kind: "irregular_verb", past: `${en}ed`, pastParticiple: `${en}ed` });
    const own = ["eat", "go", "make"].map(verb);
    const shared = ["draw", "see", "fly", "give", "teach", "go"].map(verb);

    it("keeps a lesson round to the lesson's verbs only", () => {
      const round = buildScopedVerbRound(own, shared, 10, { hasLesson: true, rng: createRng(1) });
      expect(round.map((question) => question.base).sort()).toEqual(["eat", "go", "make"]);
    });

    it("fills from the shared deck when practising across all lessons", () => {
      const round = buildScopedVerbRound(own, shared, 6, { hasLesson: false, rng: createRng(1) });
      expect(round).toHaveLength(6);
    });

    it("falls back to the shared deck when the lesson has no verbs", () => {
      const round = buildScopedVerbRound([], shared, 4, { hasLesson: true, rng: createRng(1) });
      expect(round).toHaveLength(4);
    });
  });
});
