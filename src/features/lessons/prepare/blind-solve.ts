import { isTypedType } from "@/features/games/logic/gaps";
import { z } from "zod";
import { isAnswerCorrect } from "@/lib/answers";
import type { ExerciseInput } from "../lesson-schema";

/**
 * Check C: a second model solves every gap/fix WITHOUT the key (idea: solvePrompt in
 * scripts/batch/matura-generate.ts). Exercises go in batches, so the solver loads once per batch.
 */
export type SolveVerdict = { index: number; agreed: boolean; solverAnswer: string | null; unsure: boolean };

export const solveBatchParse = z.object({ answers: z.array(z.object({ id: z.number().int(), answer: z.string(), unsure: z.boolean() })) });
export type SolveBatch = z.infer<typeof solveBatchParse>;

export const solveBatchSchema: Record<string, unknown> = {
  type: "object",
  required: ["answers"],
  properties: {
    answers: {
      type: "array",
      items: { type: "object", required: ["id", "answer", "unsure"], properties: { id: { type: "integer" }, answer: { type: "string" }, unsure: { type: "boolean" } } },
    },
  },
};

/** Asks the solver model; returns null when it gives no valid JSON. `ids` lets the caller check completeness. */
export type SolveAsk = (prompt: string, ids: readonly number[]) => Promise<SolveBatch | null>;

type Task = { id: number; exercise: ExerciseInput };

export function solveBatchPrompt(tasks: readonly Task[]): string {
  const lines = tasks.map(({ id, exercise }) => {
    const text = exercise.context ? `Text: ${exercise.context}\n   ` : "";
    return exercise.type === "fix" ? `${id}. [fix] ${text}${exercise.prompt}` : `${id}. [gap] ${text}${exercise.prompt}`;
  });
  return `Solve these English exercises for a Polish learner (secondary school, B1–B2). Give your single best answer to each.
- [gap]: only the words missing in "___", lower case. A word in CAPITALS in brackets: change the form of that word. Polish words in brackets: translate them into the gap. A sentence followed by a word in CAPITALS: rewrite with that key word unchanged. A word in lower case in brackets: use it in the correct form.
- [fix]: the sentence contains one mistake; write the whole corrected sentence.
- unsure = true when more than one answer seems equally possible or the item is unclear.
Return JSON {"answers": [{"id": <number>, "answer": "...", "unsure": true|false}]} with one entry per id.

${lines.join("\n")}`;
}

/** Ids missing from a batch answer; used as the generateJson check for the solver. */
export function missingIds(batch: SolveBatch, ids: readonly number[]): string[] {
  const seen = new Set(batch.answers.map((answer) => answer.id));
  const missing = ids.filter((id) => !seen.has(id));
  return missing.length ? [`Brak odpowiedzi dla id: ${missing.join(", ")}. Odpowiedz na każde.`] : [];
}

/** Solves every gap/fix of `exercises` (indices into that array); other types are skipped. */
export async function blindSolve(exercises: readonly ExerciseInput[], ask: SolveAsk, { batchSize = 8, only }: { batchSize?: number; only?: ReadonlySet<number> } = {}): Promise<SolveVerdict[]> {
  const tasks: Task[] = exercises.flatMap((exercise, index) => (!isTypedType(exercise.type) || (only && !only.has(index)) ? [] : [{ id: index + 1, exercise }]));
  const verdicts: SolveVerdict[] = [];
  for (let start = 0; start < tasks.length; start += batchSize) {
    const batch = tasks.slice(start, start + batchSize);
    const result = await ask(solveBatchPrompt(batch), batch.map((task) => task.id));
    for (const { id, exercise } of batch) {
      const answer = result?.answers.find((entry) => entry.id === id) ?? null;
      const agreed = Boolean(answer && !answer.unsure && isAnswerCorrect(answer.answer, exercise.answers));
      verdicts.push({ index: id - 1, agreed, solverAnswer: answer?.answer ?? null, unsure: answer?.unsure ?? true });
    }
  }
  return verdicts;
}

/** Feedback for the writer: one line per disputed exercise with the solver's answer. */
export function disputeIssues(exercises: readonly ExerciseInput[], verdicts: readonly SolveVerdict[]): string[] {
  return verdicts
    .filter((verdict) => !verdict.agreed)
    .map((verdict) => {
      const exercise = exercises[verdict.index];
      const said = verdict.solverAnswer === null ? "brak odpowiedzi" : `„${verdict.solverAnswer}”${verdict.unsure ? " (niepewnie)" : ""}`;
      return `Ćwiczenie ${verdict.index + 1} „${exercise.prompt}”: niezależny rozwiązujący podał ${said}, klucz: ${exercise.answers.join(" / ")}. Kontekst musi wymuszać jedną odpowiedź; jeśli odpowiedź rozwiązującego też jest poprawna, dopisz ją do answers.`;
    });
}
