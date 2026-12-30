import { sample, shuffle, type Rng } from "@/lib/shuffle";
import type { Card } from "../types";

export type MatchRound = {
  left: Array<{ itemId: string; text: string }>;
  right: Array<{ itemId: string; text: string }>;
};

/** Cards whose front or back repeats would make a pair ambiguous, so they are skipped. */
function uniquePairs(cards: readonly Card[]): Card[] {
  const seenFronts = new Set<string>();
  const seenBacks = new Set<string>();
  return cards.filter((card) => {
    if (seenFronts.has(card.front) || seenBacks.has(card.back)) return false;
    seenFronts.add(card.front);
    seenBacks.add(card.back);
    return true;
  });
}

export function buildMatchRound(cards: readonly Card[], pairs: number, rng: Rng = Math.random): MatchRound {
  const chosen = sample(uniquePairs(cards), pairs, rng);
  return {
    left: shuffle(chosen, rng).map((card) => ({ itemId: card.id, text: card.front })),
    right: shuffle(chosen, rng).map((card) => ({ itemId: card.id, text: card.back })),
  };
}

export type MemoryCard = { cardId: string; itemId: string; text: string; side: "front" | "back" };

export function buildMemoryDeck(cards: readonly Card[], pairs: number, rng: Rng = Math.random): MemoryCard[] {
  const chosen = sample(uniquePairs(cards), pairs, rng);
  const deck = chosen.flatMap((card): MemoryCard[] => [
    { cardId: `${card.id}-front`, itemId: card.id, text: card.front, side: "front" },
    { cardId: `${card.id}-back`, itemId: card.id, text: card.back, side: "back" },
  ]);
  return shuffle(deck, rng);
}
