import { describe, expect, it } from "vitest";
import type { ExerciseInput } from "../lesson-schema";
import { exerciseIssues } from "./exercise-issues";
import { exercisesParse, preparedParse } from "./schema";
import { demoLesson } from "./fixtures";

const gap = (prompt: string, answers: string[]): ExerciseInput => ({ type: "gap", prompt, answers, explanation: "", context: null });

describe("exerciseIssues (smoke run 2026-10-21 rewrites)", () => {
  it("flags a bracket hint that is the answer", () => {
    expect(exerciseIssues(gap("Rarely ___ (do) I travel alone.", ["do"]), "Ćw. 9")).toEqual([
      "Ćw. 9: podpowiedź w nawiasie „do” jest odpowiedzią; daj formę bazową albo inną wskazówkę.",
    ]);
  });

  it("flags a multi-word answer already in the sentence and a wrong number of gaps", () => {
    expect(exerciseIssues(gap("Never have I seen it, and ___ such a view.", ["have I seen"]), "X")).toEqual(["X: odpowiedź „have I seen” stoi już w zdaniu."]);
    expect(exerciseIssues(gap("No gap here.", ["x"]), "Y")).toEqual(["Y: luka musi mieć dokładnie jedno „___” (jest 0)."]);
  });

  it("accepts real matura formats and base-form hints", () => {
    expect(exerciseIssues(gap("I had never seen such chaos. NEVER → ___ such chaos.", ["Never had I seen"]), "A")).toEqual([]);
    expect(exerciseIssues(gap("We took a ___ (RENT) car.", ["rental"]), "B")).toEqual([]);
    expect(exerciseIssues(gap("Not only ___ (be) it expensive, but it was also dirty.", ["was it"]), "C")).toEqual([]);
    expect(exerciseIssues(gap("___ sun rises in the east.", ["the"]), "D")).toEqual([]);
  });
});

describe("schema normalisation", () => {
  it("drops context the model put on gap/fix and maps an empty game to null", () => {
    const raw = { ...demoLesson(), tasks: [{ text: "Napisz 3 zdania.", game: "" }], exercises: demoLesson().exercises.map((exercise) => ({ ...exercise, context: "Travel and holidays" })) };
    const parsed = preparedParse.parse(raw);
    expect(parsed.tasks[0]).toEqual({ text: "Napisz 3 zdania.", game: null });
    expect(parsed.exercises.every((exercise) => exercise.context === null)).toBe(true);
    expect(exercisesParse.parse({ exercises: [{ ...gap("a ___ b", ["x"]), context: "Theme" }] }).exercises[0].context).toBeNull();
  });
});
