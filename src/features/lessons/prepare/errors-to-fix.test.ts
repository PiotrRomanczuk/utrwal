import { describe, expect, it } from "vitest";
import { errorsToFix, explanationFrom, fromAppError, fromLessonError } from "./errors-to-fix";
import type { AppError } from "./types";

const app = (overrides: Partial<AppError>): AppError => ({ source: "game", prompt: "She ___ (go) to school yesterday.", answer: "goed", expected: ["went"], ...overrides });

describe("fromAppError", () => {
  it("puts the student's wrong answer into the stem as a fix, without the bracket hint", () => {
    expect(fromAppError(app({ rule: "Go jest nieregularny: went.\nPrzykład: …" }))).toEqual({
      type: "fix",
      prompt: "She goed to school yesterday.",
      answers: ["She went to school yesterday."],
      explanation: "Go jest nieregularny: went.",
      context: null,
    });
  });

  it("repeats the gap when the student skipped it", () => {
    expect(fromAppError(app({ answer: "—" }))).toMatchObject({ type: "gap", prompt: "She ___ (go) to school yesterday.", answers: ["went"], explanation: "Poprawnie: went." });
  });

  it("repeats a key word transformation as a gap", () => {
    const transformation = app({ source: "matura", prompt: "I had never seen it. NEVER → Never ___ it.", answer: "I had seen", expected: ["had I seen"] });
    expect(fromAppError(transformation)).toMatchObject({ type: "gap", prompt: "I had never seen it. NEVER → Never ___ it.", answers: ["had I seen"] });
  });

  it("turns a vocabulary-game mistake without a stem into a gap", () => {
    expect(fromAppError(app({ prompt: "mięsień", answer: "mussle", expected: ["muscle"] }))).toMatchObject({ type: "gap", prompt: "mięsień → ___", answers: ["muscle"] });
  });

  it("keeps every accepted fill as an answer of the fix", () => {
    const fix = fromAppError(app({ source: "matura", prompt: "Never ___ such a view.", answer: "I have seen", expected: ["have I seen", "had I seen"] }));
    expect(fix?.answers).toEqual(["Never have I seen such a view.", "Never had I seen such a view."]);
  });
});

describe("fromLessonError", () => {
  it("uses whole-sentence corrections and skips fragments", () => {
    expect(fromLessonError({ wrong: "I am here since Monday.", right: "I have been here since Monday.", note: "Since → present perfect." })).toMatchObject({
      type: "fix",
      answers: ["I have been here since Monday."],
      explanation: "Since → present perfect.",
    });
    expect(fromLessonError({ wrong: "by the one stone", right: "with one stone" })).toBeNull();
  });
});

describe("errorsToFix", () => {
  it("interleaves app and lesson mistakes, dedupes prompts and stops at 4", () => {
    const appErrors = [app({}), app({}), app({ prompt: "They ___ (be) late.", answer: "was", expected: ["were"] }), app({ prompt: "I ___ (see) it.", answer: "seen", expected: ["saw"] })];
    const digest = {
      covered: [],
      errors: [{ wrong: "He don't like it.", right: "He doesn't like it." }, { wrong: "She can sings well.", right: "She can sing well." }],
      unfinished: [],
      homeworkSaid: [],
      nextPlanned: "",
    };
    const result = errorsToFix({ appErrors, digest });
    expect(result.map((exercise) => exercise.prompt)).toEqual(["She goed to school yesterday.", "He don't like it.", "She can sings well.", "They was late."]);
  });

  it("returns nothing without real mistakes", () => {
    expect(errorsToFix({ appErrors: [], digest: null })).toEqual([]);
  });
});

describe("explanationFrom", () => {
  it("cuts long rules to one short line", () => {
    expect(explanationFrom("a".repeat(300), "x").length).toBeLessThanOrEqual(160);
  });
});
