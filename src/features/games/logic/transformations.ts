import { isNearMiss } from "@/lib/answers";
import { sample, type Rng } from "@/lib/shuffle";
import { checkAnswer, isPassing, plainItem } from "@/features/matura/check";
import type { Question } from "../types";

export type TransformationQuestion = { exerciseId: string; source: string; keyword: string; target: string; answers: string[]; explanation: string };

/** Matura task 8: the gap takes at most five words, the key word included. */
export const MAX_GAP_WORDS = 5;

const GAP = "___";
const KEYWORD = /\s+(\p{Lu}{2,})\s*$/u;

/**
 * A key-word transformation written as a gap exercise: "Source sentence. KEYWORD → target with ___".
 * Null for ordinary gaps (no arrow, no key word in capitals, or not exactly one gap after the arrow).
 */
export function parseTransformation(exercise: Pick<Question, "type" | "prompt">): { source: string; keyword: string; target: string } | null {
  if (exercise.type !== "gap") return null;
  const parts = exercise.prompt.split("→");
  if (parts.length !== 2) return null;
  const [left, target] = parts.map((part) => part.trim());
  const keyword = left.match(KEYWORD)?.[1];
  if (!keyword || target.split(GAP).length !== 2) return null;
  return { source: left.replace(KEYWORD, "").trim(), keyword, target };
}

/** The key word is already printed in the target ("Little ___ …"), so the gap takes the rest. */
export function isKeywordGiven(question: Pick<TransformationQuestion, "keyword" | "target">): boolean {
  return new RegExp(`\\b${question.keyword}\\b`, "i").test(question.target.replace(/\([^)]*\)/g, ""));
}

export function countWords(answer: string): number {
  return answer.trim().split(/\s+/).filter(Boolean).length;
}

export function buildTransformationRound(exercises: readonly Question[], size: number, rng: Rng = Math.random): TransformationQuestion[] {
  const suitable = exercises.flatMap((exercise) => {
    const parsed = parseTransformation(exercise);
    return parsed ? [{ exerciseId: exercise.id, ...parsed, answers: exercise.answers, explanation: exercise.explanation }] : [];
  });
  return sample(suitable, size, rng);
}

/** 75 → "1:15". */
export function formatClock(seconds: number): string {
  const whole = Math.max(0, Math.round(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

export type PaceSummary = { total: number; average: number; slowest: { label: string; seconds: number } | null };

/** Time of a finished round from the per-sentence times; sentences without a time are left out. */
export function summarisePace(results: ReadonlyArray<{ label: string; seconds?: number }>): PaceSummary | null {
  const timed = results.filter((result): result is { label: string; seconds: number } => typeof result.seconds === "number");
  if (!timed.length) return null;
  const total = timed.reduce((sum, result) => sum + result.seconds, 0);
  const slowest = timed.reduce((worst, result) => (result.seconds > worst.seconds ? result : worst));
  return { total, average: Math.round(total / timed.length), slowest: timed.length > 1 ? { label: slowest.label, seconds: slowest.seconds } : null };
}

/**
 * Same verdict as the matura check. A typo passes only where the student has spelling tolerance (dyslexia):
 * then it counts as correct but is marked "close" so the right spelling is shown. Without it a near miss is wrong but "close".
 */
export function judgeTransformation(question: Pick<TransformationQuestion, "answers">, given: string, isSpellingTolerated: boolean): { isCorrect: boolean; isClose: boolean } {
  const { verdict } = checkAnswer(plainItem(question.answers), given, isSpellingTolerated);
  const isCorrect = isPassing(verdict);
  return { isCorrect, isClose: verdict === "spelling" || (!isCorrect && isNearMiss(given, question.answers)) };
}
