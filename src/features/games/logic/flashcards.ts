import { isDue, type ProgressState } from "@/lib/leitner";
import { shuffle, type Rng } from "@/lib/shuffle";
import type { Card } from "../types";

/** Due cards first (lowest box first); if nothing is due the round is filled with the weakest cards. */
export function pickFlashcards(
  cards: readonly Card[],
  progress: ReadonlyMap<string, ProgressState>,
  now: Date,
  size: number,
  rng: Rng = Math.random,
): Card[] {
  const boxOf = (card: Card) => progress.get(card.id)?.box ?? 0;
  const byBox = (a: Card, b: Card) => boxOf(a) - boxOf(b);
  const shuffled = shuffle(cards, rng);
  const due = shuffled.filter((card) => isDue(progress.get(card.id), now)).sort(byBox);
  const rest = shuffled.filter((card) => !isDue(progress.get(card.id), now)).sort(byBox);
  return [...due, ...rest].slice(0, size);
}
