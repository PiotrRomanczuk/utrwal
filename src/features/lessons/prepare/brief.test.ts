import { describe, expect, it } from "vitest";
import { buildBrief, candidateWords, splitErrorBudget, type PrepareBriefInput } from "./brief";
import { parseProfile } from "./cefr";
import { scrubText } from "./privacy";

const base: PrepareBriefInput = {
  student: { firstName: "Ewa Kowalska", track: "matura-r", levels: { grammar: "B2" }, grade: "3 LO", hasDyslexia: true },
  lessonDate: "2026-10-23",
  programStep: { position: 4, title: "Inversion", grammar: "Never have I…", theme: "Travel", output: "essay", notes: "Ewa Kowalska prosiła o więcej zdań" },
  nextPlanned: "Następnym razem: inwersja",
  digest: {
    covered: ["Present perfect", "present perfect", " "],
    errors: [
      { wrong: "I am here since Monday.", right: "I have been here since Monday." },
      { wrong: "I am here since Monday.", right: "I have been here since Monday." },
    ],
    unfinished: [],
    homeworkSaid: ["Napisz e-mail, kontakt: ola.k@example.com, tel. +48 600 100 200"],
    nextPlanned: "",
  },
  appErrors: [],
  knownItems: ["Budget", "budget", "trip"],
  candidateWords: [{ en: "trip", level: "B1" }, { en: "journey", level: "B1" }, { en: "Journey", level: "B1" }],
  profile: { notes: ["Mama: Anna Nowakowska, anna@example.com"] },
};

describe("buildBrief", () => {
  it("keeps only the first name and scrubs contacts and surnames everywhere", () => {
    const brief = buildBrief(base);
    expect(brief.student.firstName).toBe("Ewa");
    expect(brief.programStep?.notes).toBe("Ewa prosiła o więcej zdań");
    expect(brief.digest?.homeworkSaid[0]).toBe("Napisz e-mail, kontakt: [e-mail], tel. [telefon]");
    expect(JSON.stringify(brief.profile)).not.toMatch(/Nowakowska|anna@/);
  });

  it("dedupes covered topics, errors, known items and candidates (minus known)", () => {
    const brief = buildBrief(base);
    expect(brief.digest?.covered).toEqual(["Present perfect"]);
    expect(brief.digest?.errors).toHaveLength(1);
    expect(brief.knownItems).toEqual(["Budget", "trip"]);
    expect(brief.candidateWords.map((word) => word.en)).toEqual(["journey"]);
  });

  it("caps errors at 12 and puts repeated app mistakes first", () => {
    const appErrors = Array.from({ length: 15 }, (_, i) => ({ source: "game" as const, prompt: `Sentence ${i} ___.`, answer: "x", expected: ["y"] }));
    appErrors.push({ ...appErrors[7] }, { ...appErrors[7] });
    const brief = buildBrief({ ...base, appErrors });
    expect(brief.appErrors[0].prompt).toBe("Sentence 7 ___.");
    expect((brief.digest?.errors.length ?? 0) + brief.appErrors.length).toBe(12);
  });

  it("rejects an invalid brief", () => {
    expect(() => buildBrief({ ...base, lessonDate: "23.10.2026" })).toThrow();
  });
});

describe("splitErrorBudget", () => {
  it("shares 12 between lesson and app, giving unused places to the other side", () => {
    expect(splitErrorBudget(20, 20)).toEqual([6, 6]);
    expect(splitErrorBudget(2, 20)).toEqual([2, 10]);
    expect(splitErrorBudget(20, 1)).toEqual([11, 1]);
    expect(splitErrorBudget(0, 0)).toEqual([0, 0]);
  });
});

describe("scrubText", () => {
  it("keeps ISO dates and ordinary capitalised words", () => {
    expect(scrubText("Lekcja 2026-10-14 w Polsce, New York", "Gosia")).toBe("Lekcja 2026-10-14 w Polsce, New York");
    expect(scrubText("Gosia Nowak i pan Wiśniewski", "Gosia")).toBe("Gosia i pan [nazwisko]");
  });
});

describe("candidateWords", () => {
  const entries = parseProfile(
    ["headword,pos,CEFR,CoreInventory 1,CoreInventory 2,Threshold", "luggage,noun,B1,Travel and services vocab,,Travel", "budget,noun,B1,,,", "trip,noun,A2,,,Travel", "abroad,adverb,B1,,,Travel", "employ,verb,B1,Work and Jobs,,"].join("\n"),
  );

  it("prefers theme-tagged words at the level, then fills with frequent ones, minus known", () => {
    expect(candidateWords("Podróże", "B1", 3, ["abroad"], entries).map((word) => word.en)).toEqual(["luggage", "budget", "employ"]);
  });

  it("loads the real CEFR-J list", () => {
    const words = candidateWords("Travel", "B2", 10);
    expect(words).toHaveLength(10);
    expect(words.every((word) => word.level === "B2")).toBe(true);
  });
});
