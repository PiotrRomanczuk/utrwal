import { sample, type Rng } from "@/lib/shuffle";
import type { Card } from "../types";

export type DictationQuestion = { itemId: string; answer: string; hint: string };

const MAX_LENGTH = 40;

/** Fronts of cards read aloud, words and short phrases; "either … or" cannot be spoken. */
export function buildDictationRound(cards: readonly Card[], size: number, rng: Rng = Math.random): DictationQuestion[] {
  const suitable = cards.filter((card) => card.front.length <= MAX_LENGTH && !/…|\.\.\./.test(card.front));
  return sample(suitable, size, rng).map((card) => ({ itemId: card.id, answer: card.front, hint: card.back }));
}
