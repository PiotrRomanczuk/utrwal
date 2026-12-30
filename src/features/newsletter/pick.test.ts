import { describe, expect, it } from "vitest";
import { blockFor, issueContentSchema, levelFor } from "./content";
import { pickLevelBlock, pickMistake, type WordCandidate } from "./pick";
import { sendTimeFor, weekOf } from "./week";

const word = (en: string, pl: string, extra: Partial<WordCandidate> = {}): WordCandidate => ({ en, pl, example: `${en}.`, isVerified: false, examCount: 0, ...extra });

describe("pickMistake", () => {
  const pool = [1, 2, 3].map((n) => ({ key: `m${n}`, wrong: "w", right: "r", why: "y" }));
  it("takes the first unused one and starts over when all are used", () => {
    expect(pickMistake(pool, new Set(["m1"])).key).toBe("m2");
    expect(pickMistake(pool, new Set(["m1", "m2", "m3"])).key).toBe("m1");
  });
});

describe("pickLevelBlock", () => {
  const candidates = [word("cat", "kot"), word("dog", "pies", { isVerified: true }), word("house", "dom", { examCount: 4 }), word("home", "dom"), word("tree", "drzewo")];

  it("picks three distinct words, prefers verified and exam words, skips used ones", () => {
    const block = pickLevelBlock(candidates, new Set(["tree"]), 7)!;
    expect(block.words.map((w) => w.en)).toEqual(["dog", "house", "cat"]);
    expect(new Set(block.words.map((w) => w.pl)).size).toBe(3);
  });

  it("is deterministic for a seed and builds a quiz with the right answer", () => {
    const a = pickLevelBlock(candidates, new Set(), 3)!;
    expect(pickLevelBlock(candidates, new Set(), 3)).toEqual(a);
    const asked = a.quiz.question.match(/„(.+)”/)![1];
    expect(a.quiz.options[a.quiz.answerIndex]).toBe(a.words.find((w) => w.en === asked)!.pl);
  });

  it("returns null when fewer than three words are left", () => {
    expect(pickLevelBlock(candidates.slice(0, 2), new Set(), 1)).toBeNull();
  });
});

describe("levels", () => {
  const block = pickLevelBlock([word("a", "1"), word("b", "2"), word("c", "3")], new Set(), 1)!;
  const content = issueContentSchema.parse({ mistake: { key: "k", wrong: "w", right: "r", paragraphs: ["p"] }, levels: { A2: block, B1: block } });

  it("reads A2 for no result and for a level without words", () => {
    expect(levelFor(null)).toBe("A2");
    expect(levelFor("C2")).toBe("A2");
    expect(blockFor(content, "B1")?.level).toBe("B1");
    expect(blockFor(content, "C1")?.level).toBe("A2");
  });
});

describe("week", () => {
  it("finds Monday in Polish time", () => {
    expect(weekOf(new Date("2026-10-29T10:00:00Z"))).toBe("2026-10-26"); // Thursday
    expect(weekOf(new Date("2026-11-01T22:30:00Z"))).toBe("2026-10-26"); // Sunday 23:30 in Warsaw
    expect(weekOf(new Date("2026-11-01T23:30:00Z"))).toBe("2026-11-02"); // already Monday in Warsaw
  });

  it("sends on Sunday 18:00 Warsaw time in winter and in summer", () => {
    expect(sendTimeFor("2026-10-26").toISOString()).toBe("2026-11-01T17:00:00.000Z");
    expect(sendTimeFor("2027-06-07").toISOString()).toBe("2027-06-13T16:00:00.000Z");
  });
});
