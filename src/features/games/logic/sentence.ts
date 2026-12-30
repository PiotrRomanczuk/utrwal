import { normalizeAnswer } from "@/lib/answers";
import { sample, shuffle, type Rng } from "@/lib/shuffle";
import type { Question } from "../types";

export type SentenceQuestion = { exerciseId: string; answer: string; alternatives: string[]; words: string[]; explanation: string };

/** Shorter sentences are trivial, longer ones make too many tiles for a phone. */
export const MIN_WORDS = 4;
export const MAX_WORDS = 12;

const GAP = "___";

/**
 * The finished sentence behind a gap or fix exercise. Gap: the first answer goes into the gap, the
 * every bracket ("___ (I / see)", "(I)", "(+)") is dropped, and of a transformation ("source. KEY → target")
 * only the target stays. Fix: the first corrected sentence. Null when there is no single gap.
 */
export function fullSentence(exercise: Pick<Question, "type" | "prompt" | "answers">): string | null {
  const answer = exercise.answers[0]?.trim();
  if (!answer) return null;
  if (exercise.type === "fix") return answer;
  if (exercise.type !== "gap" || exercise.prompt.split(GAP).length !== 2) return null;
  const target = exercise.prompt.split("→").at(-1) ?? exercise.prompt;
  if (!target.includes(GAP)) return null;
  return target
    .replace(/\s*\([^)]*\)/g, "")
    .replace(GAP, answer)
    .replace(/\s+/g, " ")
    .replace(/\s+([.,!?])/g, "$1")
    .trim();
}

/** A dash standing alone is not a word: it stays on the tile of the word before it. */
export function wordsOf(sentence: string): string[] {
  return sentence.replace(/ ([–—-])(?= )/g, "\u00a0$1").split(" ").filter(Boolean);
}

/**
 * Tiles must not give the order away: the first word loses its capital (unless it is "I" or the word is
 * capitalised everywhere, like a name) and the sentence loses its final full stop ("?" and "!" stay: they tell a question from a statement).
 */
export function tileWords(sentence: string): string[] {
  const words = wordsOf(sentence.replace(/\.+$/, ""));
  const [first, ...rest] = words;
  if (!first) return [];
  const keepsCapital = /^I(?:'|$)/.test(first) || rest.includes(first);
  return [keepsCapital ? first : first.charAt(0).toLowerCase() + first.slice(1), ...rest];
}

/** Word tiles in a different order than the sentence (when the words allow it). */
export function scrambleWords(words: readonly string[], rng: Rng = Math.random): string[] {
  if (new Set(words).size < 2) return [...words];
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const mixed = shuffle(words, rng);
    if (mixed.join(" ") !== words.join(" ")) return mixed;
  }
  return [...words].reverse();
}

const plain = (text: string) => normalizeAnswer(text.replace(/\.+$/, ""));

/** Capitals and the final full stop do not matter: the tiles come without them. Any listed alternative counts too. */
export function isSentenceCorrect(assembled: readonly string[], answer: string, alternatives: readonly string[] = []): boolean {
  const given = plain(assembled.join(" "));
  return [answer, ...alternatives].some((sentence) => plain(sentence) === given);
}

const tileSet = (sentence: string) => tileWords(sentence).map((word) => word.toLowerCase()).sort().join(" ");

/** Other corrected sentences of a fix exercise built from the very same tiles (only the order differs). */
function sameTileAnswers(exercise: Pick<Question, "type" | "answers">, answer: string): string[] {
  if (exercise.type !== "fix") return [];
  return exercise.answers.map((item) => item.trim()).filter((item) => item !== answer && tileSet(item) === tileSet(answer));
}

/** The tile to place first: the first word of the sentence. -1 when it is missing. */
export function firstWordTile(words: readonly string[], answer: string): number {
  return words.indexOf(tileWords(answer)[0] ?? "");
}

/** The free tile to focus after `from` was placed (or taken back): the next one in order, wrapping round. -1 when none is free. */
export function nextFreeTile(total: number, placed: readonly number[], from: number): number {
  for (let step = 1; step <= total; step += 1) {
    const tile = (from + step) % total;
    if (!placed.includes(tile)) return tile;
  }
  return -1;
}

/** Exercises that make a puzzle: one finished sentence of MIN_WORDS–MAX_WORDS words. */
function suitableSentences<T extends Pick<Question, "type" | "prompt" | "answers">>(exercises: readonly T[]) {
  return exercises.flatMap((exercise) => {
    const answer = fullSentence(exercise);
    const count = answer ? wordsOf(answer).length : 0;
    return answer && count >= MIN_WORDS && count <= MAX_WORDS ? [{ exercise, answer }] : [];
  });
}

/** How many puzzles the exercises can make: the picker uses it, so it cannot disagree with the round. */
export function countSentences(exercises: readonly Pick<Question, "type" | "prompt" | "answers">[]): number {
  return suitableSentences(exercises).length;
}

export function buildSentenceRound(exercises: readonly Question[], size: number, rng: Rng = Math.random): SentenceQuestion[] {
  return sample(suitableSentences(exercises), size, rng).map(({ exercise, answer }) => ({
    exerciseId: exercise.id,
    answer,
    alternatives: sameTileAnswers(exercise, answer),
    words: scrambleWords(tileWords(answer), rng),
    explanation: exercise.explanation,
  }));
}
