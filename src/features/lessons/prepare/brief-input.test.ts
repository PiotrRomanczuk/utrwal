import { describe, expect, it } from "vitest";
import { digestFrom, gameMissToError, lastLessonDate, nextPlannedFrom, toBriefInput } from "./brief-input";
import { buildBrief } from "./brief";

const digest = { found: true, covered: ["first conditional"], errors: [{ wrong: "If it will rain", right: "If it rains" }], unfinished: [], homeworkSaid: [], nextPlanned: "second conditional" };

describe("brief input", () => {
  it("takes the plan for the next lesson from the teacher's notes", () => {
    expect(nextPlannedFrom("Plan 60 min…\nNastępnym razem: inwersja (never have I).")).toBe("inwersja (never have I).");
    expect(nextPlannedFrom("")).toBe("");
  });

  it("uses a digest only when Claude found the recording", () => {
    expect(digestFrom({ found: false, reason: "brak nagrania" })).toBeNull();
    expect(digestFrom({ found: true })).toBeNull();
    expect(digestFrom(digest)?.errors).toHaveLength(1);
  });

  it("turns wrong game answers into app errors", () => {
    expect(gameMissToError({ prompt: "If it ___ (rain)", answers: ["rains"], explanation: "Po if: Present Simple.", en: null, answer: "will rain" })).toMatchObject({ prompt: "If it ___ (rain)", expected: ["rains"], rule: "Po if: Present Simple." });
    expect(gameMissToError({ prompt: null, answers: null, explanation: null, en: "strength", answer: "strenght" })).toMatchObject({ expected: ["strength"] });
    expect(gameMissToError({ prompt: null, answers: null, explanation: null, en: "strength", answer: "" })).toBeNull();
  });

  it("turns a sentence-puzzle miss into a whole-sentence pair marked as word order", () => {
    const error = gameMissToError({ game: "ukladanka", type: "gap", prompt: "Never before ___ (I / see) such a crowded beach.", answers: ["have I seen"], explanation: "", en: null, answer: "never before I have seen such a crowded beach" });
    expect(error).toMatchObject({ expected: ["Never before have I seen such a crowded beach."], rule: expect.stringContaining("Szyk zdania") });
    expect(gameMissToError({ game: "sortowanie", type: "sort", prompt: "luggage", answers: ["Uncountable"], explanation: "", en: null, answer: "Countable" })).toBeNull();
    expect(gameMissToError({ game: "ukladanka", prompt: "x", answers: ["y"], explanation: "", en: null, answer: "z" })).toBeNull();
  });

  it("goes one week back for the last lesson, across the time change", () => {
    expect(lastLessonDate("2026-10-28")).toBe("2026-10-21");
  });

  it("builds a brief buildBrief accepts", () => {
    const input = toBriefInput({
      student: { firstName: "Ewa", track: "matura-r", grade: "", hasDyslexia: true, profile: { errors: [] } },
      levels: { grammar: "B2" },
      lessonDate: "2026-10-28",
      step: { position: 3, title: "Inversion", grammar: "Inversion", theme: "praca", output: "", notes: "" },
      teacherNotesMd: "Następnym razem (28.10): inwersja",
      digest,
      appErrors: [],
      knownItems: ["regret"],
      maturaUnit: null,
    });
    const brief = buildBrief(input);
    expect(brief.student.grade).toBeNull();
    expect(brief.digest?.nextPlanned).toBe("second conditional");
    expect(brief.programStep?.position).toBe(3);
    expect(brief.nextPlanned).toBe("inwersja");
  });
});
