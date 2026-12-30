import { isAnswerCorrect, normalizeAnswer } from "@/lib/answers";
import type { ExerciseInput } from "../lesson-schema";

/**
 * Per-exercise sanity the model (and its rewrites) must pass. Found in the first smoke run
 * (2026-10-21): rewrites like "Rarely ___ (do) I travel alone." → "do" passed the blind solver
 * only because the bracket gave the answer away.
 */
export function exerciseIssues(exercise: ExerciseInput, label: string): string[] {
  if (exercise.type !== "gap") return [];
  const issues: string[] = [];
  const gaps = exercise.prompt.split("___").length - 1;
  if (gaps !== 1) issues.push(`${label}: luka musi mieć dokładnie jedno „___” (jest ${gaps}).`);
  const hint = exercise.prompt.match(/___\s*\(([^)]+)\)/)?.[1] ?? "";
  if (hint && isAnswerCorrect(hint, exercise.answers)) issues.push(`${label}: podpowiedź w nawiasie „${hint}” jest odpowiedzią; daj formę bazową albo inną wskazówkę.`);
  const prompt = ` ${normalizeAnswer(exercise.prompt.replace(/___\s*\([^)]*\)|___/g, " "))} `;
  const leaked = exercise.answers.find((answer) => normalizeAnswer(answer).includes(" ") && prompt.includes(` ${normalizeAnswer(answer)} `));
  if (leaked) issues.push(`${label}: odpowiedź „${leaked}” stoi już w zdaniu.`);
  return issues;
}
