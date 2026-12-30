import { isAnswerCorrect, normalizeAnswer } from "@/lib/answers";
import { SKIPPED_ANSWER } from "@/features/games/types";
import type { ExerciseInput } from "../lesson-schema";
import type { AppError, BriefError, PrepareBrief } from "./types";

export const MAX_FIXED = 4;
const GAP = "___";
const EXPLANATION_MAX = 160;

/** Exercise written by the program (answer first), never by the model. */
export type FixedExercise = Pick<ExerciseInput, "type" | "prompt" | "answers" | "explanation"> & { context: null };

/** One Polish line: the first line of the rule, or a plain "Poprawnie: …". */
export function explanationFrom(rule: string | undefined, right: string): string {
  const line = (rule ?? "").split("\n").map((part) => part.trim()).find(Boolean);
  const text = line ?? `Poprawnie: ${right}.`;
  return text.length > EXPLANATION_MAX ? `${text.slice(0, EXPLANATION_MAX - 1).trimEnd()}…` : text;
}

function isRealAttempt(answer: string): boolean {
  const trimmed = answer.trim();
  return trimmed !== "" && trimmed !== SKIPPED_ANSWER;
}

/**
 * Game / matura mistake → exercise. Stem with "___" and a real wrong answer → `fix` (the student's own
 * sentence, answers = every expected fill substituted). Skipped answer → the same `gap` again.
 * No stem (vocabulary games: prompt is the Polish word) → `gap` "mięsień → ___".
 */
export function fromAppError(error: AppError): FixedExercise | null {
  const expected = error.expected.map((answer) => answer.trim()).filter(Boolean);
  if (!expected.length) return null;
  const explanation = explanationFrom(error.rule, expected[0]);
  const hasStem = error.prompt.split(GAP).length === 2;
  if (!hasStem) return { type: "gap", prompt: `${error.prompt.trim()} → ${GAP}`, answers: expected, explanation, context: null };
  // A transformation ("source. KEYWORD → ___") is practised again as it was; a "fix" of it reads oddly.
  const isTransformation = error.prompt.includes("→");
  if (isTransformation || !isRealAttempt(error.answer) || isAnswerCorrect(error.answer, expected)) {
    return { type: "gap", prompt: error.prompt.trim(), answers: expected, explanation, context: null };
  }
  // The base-form hint after the gap ("___ (rain)") makes no sense in a finished sentence.
  const stem = error.prompt.replace(/___\s*\([^)]*\)/, GAP);
  const fill = (word: string) => stem.replace(GAP, word.trim()).replace(/\s+/g, " ").replace(/\s+([.,!?])/g, "$1").trim();
  return { type: "fix", prompt: fill(error.answer), answers: expected.map(fill), explanation, context: null };
}

/** A whole English sentence: capital letter, end punctuation, at least 3 words. */
function isSentence(text: string): boolean {
  return /^[A-Z]/.test(text) && /[.!?]$/.test(text) && normalizeAnswer(text).split(" ").length >= 3;
}

/** A lesson correction becomes `fix` only when both sides are whole sentences that differ (fragments stay corrections). */
export function fromLessonError(error: BriefError): FixedExercise | null {
  const wrong = error.wrong.trim();
  const right = error.right.trim();
  if (!isSentence(wrong) || !isSentence(right) || normalizeAnswer(wrong) === normalizeAnswer(right)) return null;
  return { type: "fix", prompt: wrong, answers: [right], explanation: explanationFrom(error.note, right), context: null };
}

/** Up to 4 answer-first exercises from real mistakes, app and lesson mistakes in turn; one per prompt. */
export function errorsToFix(brief: Pick<PrepareBrief, "appErrors" | "digest">, max = MAX_FIXED): FixedExercise[] {
  const fromApp = brief.appErrors.map(fromAppError).filter((entry): entry is FixedExercise => entry !== null);
  const fromLesson = (brief.digest?.errors ?? []).map(fromLessonError).filter((entry): entry is FixedExercise => entry !== null);
  const interleaved: FixedExercise[] = [];
  for (let i = 0; i < Math.max(fromApp.length, fromLesson.length); i += 1) {
    if (fromApp[i]) interleaved.push(fromApp[i]);
    if (fromLesson[i]) interleaved.push(fromLesson[i]);
  }
  const seen = new Set<string>();
  return interleaved
    .filter((exercise) => {
      const key = normalizeAnswer(exercise.prompt);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, max);
}
