import type { GameSlug } from "../catalog";

/** The game whose queue "solved" ordering feeds: only a typed answer in "Luki" counts as solving a gap. */
export const SOLVED_GAME: GameSlug = "luki";

export type SolvingAttempt = { exerciseId: string | null; game: string };

/** Exercise ids solved in "Luki"; the same exercise placed as a sentence puzzle does not count. */
export function solvedIdsFrom(rows: readonly SolvingAttempt[]): Set<string> {
  return new Set(rows.flatMap((row) => (row.exerciseId && row.game === SOLVED_GAME ? [row.exerciseId] : [])));
}
