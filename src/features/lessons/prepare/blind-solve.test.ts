import { describe, expect, it, vi } from "vitest";
import type { ExerciseInput } from "../lesson-schema";
import { blindSolve, disputeIssues, missingIds, solveBatchPrompt, type SolveAsk } from "./blind-solve";

const ex = (type: ExerciseInput["type"], prompt: string, answers: string[], context: string | null = null): ExerciseInput => ({ type, prompt, answers, explanation: "", context });

const exercises = [
  ex("gap", "Never ___ such a view.", ["have I seen"]),
  ex("fix", "She don't like it.", ["She doesn't like it."]),
  ex("tfni", "Tom is happy.", ["T"], "Tom is happy."),
  ex("gap", "Rarely ___ late.", ["is he"]),
];

describe("blindSolve", () => {
  it("compares the solver's answers with the key, ignoring contractions; skips tfni", async () => {
    const ask = vi.fn<SolveAsk>(async () => ({
      answers: [
        { id: 1, answer: "have I seen", unsure: false },
        { id: 2, answer: "She does not like it", unsure: false },
        { id: 4, answer: "he is", unsure: false },
      ],
    }));
    const verdicts = await blindSolve(exercises, ask);
    expect(ask).toHaveBeenCalledTimes(1);
    expect(ask.mock.calls[0][1]).toEqual([1, 2, 4]);
    expect(verdicts).toEqual([
      { index: 0, agreed: true, solverAnswer: "have I seen", unsure: false },
      { index: 1, agreed: true, solverAnswer: "She does not like it", unsure: false },
      { index: 3, agreed: false, solverAnswer: "he is", unsure: false },
    ]);
  });

  it("counts an unsure or missing answer as a dispute and batches the calls", async () => {
    const ask = vi.fn<SolveAsk>(async (_prompt, ids) => (ids[0] === 1 ? { answers: [{ id: 1, answer: "have I seen", unsure: true }] } : null));
    const verdicts = await blindSolve(exercises, ask, { batchSize: 2 });
    expect(ask).toHaveBeenCalledTimes(2);
    expect(verdicts.map((verdict) => verdict.agreed)).toEqual([false, false, false]);
    expect(verdicts[2]).toEqual({ index: 3, agreed: false, solverAnswer: null, unsure: true });
  });

  it("solves only the chosen indices", async () => {
    const ask = vi.fn<SolveAsk>(async () => ({ answers: [{ id: 4, answer: "is he", unsure: false }] }));
    expect(await blindSolve(exercises, ask, { only: new Set([3]) })).toEqual([{ index: 3, agreed: true, solverAnswer: "is he", unsure: false }]);
  });
});

describe("prompt and feedback", () => {
  it("never shows the key to the solver", () => {
    const prompt = solveBatchPrompt([{ id: 1, exercise: exercises[0] }]);
    expect(prompt).toContain("1. [gap] Never ___ such a view.");
    expect(prompt).not.toContain("have I seen");
  });

  it("lists missing ids and describes disputes for the writer", () => {
    expect(missingIds({ answers: [{ id: 1, answer: "x", unsure: false }] }, [1, 2])).toEqual(["Brak odpowiedzi dla id: 2. Odpowiedz na każde."]);
    expect(disputeIssues(exercises, [{ index: 3, agreed: false, solverAnswer: "he is", unsure: false }])[0]).toMatch(/^Ćwiczenie 4 „Rarely ___ late.”: niezależny rozwiązujący podał „he is”, klucz: is he\./);
  });
});
