import { describe, expect, it } from "vitest";
import { checkVocabLevel, lessonText } from "./vocab-level";
import { englishSentences, levelOf, normaliseToken } from "./vocab-tokens";
import { loadLevels } from "./vocab-level";

/** Reference numbers come from `python3 scripts/cefr-vocab-check.py` on the same texts (2026-10-21). */
const B1_TEXT = `Last summer my family travelled abroad for the first time.
We packed our luggage the night before and woke up very early.
The journey was long because our flight had a delay of three hours.
My brother was bored, so he played games on his phone the whole time.
When we finally arrived, the hotel was beautiful and the weather was perfect.
Uczeń czyta tekst i odpowiada na pytania.
We had a small budget, but we still visited many interesting places.`;
const B1_ITEMS = ["luggage", "abroad", "journey", "budget", "delay", "itinerary"];

const B2_TEXT = `Never before had the government faced such fierce opposition to its housing policy.
Scarcely had the minister finished his speech when the protesters started chanting.
Not only did the reform increase rents, but it also discouraged young people from settling in cities.
Little did they know that the inevitable consequences would be felt for decades.
Many commuters were reluctant to abandon their cars despite the congestion charge.`;
const B2_ITEMS = ["reluctant", "inevitable", "commute", "scarcely"];

describe("checkVocabLevel (parity with cefr-vocab-check.py)", () => {
  const levels = loadLevels();

  it("B1 text: 6 sentences, 61 tokens, 100% ≤ B1, items 17% in band / 17% above", () => {
    const result = checkVocabLevel(B1_TEXT, B1_ITEMS, "B1", levels);
    expect([result.sentences, result.tokens]).toEqual([6, 61]);
    expect(result.coverage).toBe(1);
    expect(result.meanSentence).toBeCloseTo(10.17, 1);
    expect(result.items.band).toBeCloseTo(1 / 6);
    expect(result.items.aboveList).toEqual(["itinerary=C1"]);
    expect(result.ok).toBe(false);
    expect(result.issues).toEqual(["Słówka w paśmie B1: 17% (min 60%); za łatwe albo za trudne."]);
  });

  it("B2 text read at B1: 83.9% coverage and 75% of items above the band", () => {
    const result = checkVocabLevel(B2_TEXT, B2_ITEMS, "B1", levels);
    expect([result.sentences, result.tokens]).toEqual([5, 62]);
    expect(result.coverage).toBeCloseTo(0.839, 3);
    expect(result.items.above).toBe(0.75);
    expect(result.hard.slice(0, 3)).toEqual(["fierce×1", "scarcely×1", "minister×1"]);
  });

  it("the same B2 text at B2: items fit the band", () => {
    const result = checkVocabLevel(B2_TEXT, B2_ITEMS, "B2", levels);
    expect(result.items.band).toBe(0.75);
    expect(result.items.above).toBe(0);
    expect(result.coverage).toBeGreaterThan(0.9);
  });
});

describe("tokens", () => {
  const levels = loadLevels();

  it("normalises contractions and drops short tokens like the python", () => {
    expect(normaliseToken("don't")).toBe("not");
    expect(normaliseToken("They’re")).toBe("they");
    expect(normaliseToken("to")).toBeNull();
    expect(levelOf("stopped", levels)).toBe("A1");
  });

  it("skips proper nouns and the student's name (documented deviation)", () => {
    const [sentence] = englishSentences("Yesterday Gosia met Kasia in Warsaw after school.", levels, ["gosia"]);
    expect(sentence).toEqual(["yesterday", "met", "after", "school"]);
  });
});

describe("lessonText", () => {
  it("measures fix answers instead of the deliberately wrong prompts and fills gaps", () => {
    const text = lessonText({
      notesMd: "notes",
      planMd: "plan",
      exercises: [
        { type: "fix", prompt: "She goed home.", answers: ["She went home."], explanation: "", context: null },
        { type: "gap", prompt: "I ___ tired.", answers: ["am"], explanation: "", context: null },
      ],
    });
    expect(text).toBe("notes\nplan\nShe went home.\nI am tired.");
  });
});
