import { describe, expect, it } from "vitest";
import { buildDraft, mentionsName } from "./build-draft";
import { draftIssues, fallbackText } from "./draft-prompt";
import type { WordCandidate } from "./pick";

const mistake = { key: "agree", wrong: "I'm agree.", right: "I agree.", why: "Agree to czasownik." };
const words = (prefix: string): WordCandidate[] => [1, 2, 3, 4].map((n) => ({ en: `${prefix}${n}`, pl: `${prefix}-pl${n}`, example: "Ex.", isVerified: false, examCount: 0 }));
const text = { subject: "„I'm agree” brzmi logicznie", preheader: "I właśnie dlatego mówi tak pół Polski.", paragraphs: ["Mówisz po prostu **I agree**.", "Bo „I am” to pierwsze zdanie."] };

describe("draftIssues", () => {
  it("accepts the bold form with other quotes and punctuation, rejects a missing one and an exclamation", () => {
    expect(draftIssues({ ...text, paragraphs: ["Mówisz **I agree.**", "x"] }, mistake)).toEqual([]);
    expect(draftIssues({ ...text, paragraphs: ["Mówisz I agree.", "x"] }, mistake)).toHaveLength(1);
    expect(draftIssues({ ...text, subject: "Uwaga!" }, mistake)).toEqual(["subject: no exclamation marks"]);
  });
});

describe("mentionsName", () => {
  it("finds a whole first name, not a fragment", () => {
    expect(mentionsName(["Gosia powiedziała"], ["Gosia"])).toBe(true);
    expect(mentionsName(["Rozgosia"], ["Gosia"])).toBe(false);
    expect(mentionsName(["anything"], ["(.*)"])).toBe(false);
  });
});

describe("buildDraft", () => {
  const deps = {
    pool: [mistake, { ...mistake, key: "other" }],
    used: { mistakeKeys: new Set<string>(), words: new Set<string>() },
    candidates: async (level: string) => (level === "C1" ? [] : words(level)),
    write: async () => text,
    names: ["Ola"],
    fallback: fallbackText,
    seed: 1,
  };

  it("fills the levels with words, skips a level without words and never repeats a word across levels", async () => {
    const draft = await buildDraft(deps);
    expect(Object.keys(draft.content.levels)).toEqual(["A1", "A2", "B1", "B2"]);
    expect(draft.content.mistake).toMatchObject({ key: "agree", paragraphs: text.paragraphs });
    const all = Object.values(draft.content.levels).flatMap((block) => block!.words.map((w) => w.en));
    expect(new Set(all).size).toBe(all.length);
  });

  it("drops a model text that names a student", async () => {
    const draft = await buildDraft({ ...deps, write: async () => ({ ...text, paragraphs: ["Ola mówi **I agree**."] }) });
    expect(draft.subject).toBe(fallbackText(mistake).subject);
  });
});
