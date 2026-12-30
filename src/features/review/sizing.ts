import type { GameSlug } from "@/features/games/catalog";
import { plural, WORDS } from "@/lib/plural";

/** About five minutes: short rounds of four different games, so recall is tested in several ways. */
export const REVIEW_STAGES: ReadonlyArray<{ game: GameSlug; size: number }> = [
  { game: "fiszki", size: 6 },
  { game: "quiz", size: 5 },
  { game: "luki", size: 4 },
  { game: "pisownia", size: 4 },
];

/** How many questions one daily review asks at most, whatever is due. */
export const REVIEW_BATCH = REVIEW_STAGES.reduce((sum, stage) => sum + stage.size, 0);

const SECONDS_PER_ITEM = 15;

/** The part of today's due words that fits into one review. */
export function reviewBatchSize(dueCount: number): number {
  return Math.max(0, Math.min(dueCount, REVIEW_BATCH));
}

/** Whole minutes for a batch of this size, never less than one. */
export function reviewMinutes(batchSize: number): number {
  return Math.max(1, Math.round((batchSize * SECONDS_PER_ITEM) / 60));
}

export type ReviewSizing = { batch: number; minutes: number; headline: string; detail: string };

/**
 * Copy for the practice card: the big number is what the student will actually do today,
 * and when more is waiting the detail says so, so a long queue never looks like one sitting.
 */
export function describeReview(dueCount: number): ReviewSizing {
  const batch = reviewBatchSize(dueCount);
  const minutes = reviewMinutes(batch);
  const words = plural(batch, WORDS).replace(/^\d+ /, "");
  if (dueCount > batch) {
    return { batch, minutes, headline: `${words} na dziś`, detail: `z ${plural(dueCount, WORDS)} do powtórki · ok. ${minutes} min` };
  }
  return { batch, minutes, headline: `${words} do powtórki`, detail: `powtórka ok. ${minutes} min` };
}
