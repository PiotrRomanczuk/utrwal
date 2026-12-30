import { countWordChanges } from "@/lib/answer-diff";
import { LETTERS, plural } from "@/lib/plural";
import type { Question } from "../types";
import { lettersOnly } from "./spelling";
import type { VerbQuestion } from "./verbs";

const SENTENCE_WORDS = ["słowo", "słowa", "słów"] as const;

function firstLetter(text: string): string {
  return [...text.trim()].find((char) => /\p{L}/u.test(char)) ?? text.trim().charAt(0);
}

/** A nudge, never the answer: first letter and length for a gap, how many words to change for a fix. */
export function gapHint(exercise: Question): string {
  const answer = exercise.answers[0] ?? "";
  if (exercise.type === "fix") {
    const changes = countWordChanges(exercise.prompt, answer);
    return changes > 0 ? `Zmień ${plural(changes, SENTENCE_WORDS)}` : "Porównaj zdanie słowo po słowie";
  }
  const words = answer.trim().split(/\s+/).filter(Boolean).length;
  const length = plural(lettersOnly(answer).length, LETTERS);
  const size = words > 1 ? `${plural(words, SENTENCE_WORDS)}, ${length}` : length;
  return `Zaczyna się na ${firstLetter(answer)}…, ${size}`;
}

/** First letter of each form; alternatives like "was/were" give the first one. */
export function verbHint(question: Pick<VerbQuestion, "past" | "pastParticiple">): string {
  return `II forma: ${firstLetter(question.past)}…, III forma: ${firstLetter(question.pastParticiple)}…`;
}

/** Tile that holds the first letter of the answer, or -1 when there is none. */
export function firstLetterTile(letters: readonly string[], answer: string): number {
  return letters.indexOf(lettersOnly(answer).charAt(0));
}
