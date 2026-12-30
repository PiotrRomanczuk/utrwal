import { sample, shuffle, type Rng } from "@/lib/shuffle";
import type { Card } from "../types";

export type SpellingQuestion = { itemId: string; hint: string; answer: string; letters: string[] };

/** Longer words make too many tiles to arrange on a phone (FB-10: electromyography). */
export const MAX_LENGTH = 10;

/** Letter tiles for a word; spaces and hyphens are kept out of the tiles and typed for the student. */
export function scramble(word: string, rng: Rng = Math.random): string[] {
  const letters = [...word.toLowerCase()].filter((char) => /\p{L}/u.test(char));
  if (new Set(letters).size < 2) return letters;
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const mixed = shuffle(letters, rng);
    if (mixed.join("") !== letters.join("")) return mixed;
  }
  return [...letters].reverse();
}

export function lettersOnly(word: string): string {
  return [...word.toLowerCase()].filter((char) => /\p{L}/u.test(char)).join("");
}

export function buildSpellingRound(cards: readonly Card[], size: number, rng: Rng = Math.random): SpellingQuestion[] {
  // Single words only: tiles cannot show where a space goes, nor type a digit ("ISO9001").
  const suitable = cards.filter((card) => card.isSpellable && !/[\s\d]/.test(card.front) && lettersOnly(card.front).length <= MAX_LENGTH);
  return sample(suitable, size, rng).map((card) => ({
    itemId: card.id,
    hint: card.back,
    answer: card.front,
    letters: scramble(card.front, rng),
  }));
}
