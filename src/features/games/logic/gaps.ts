import { shuffle, type Rng } from "@/lib/shuffle";

/** Exercises answered by typing; every other type has a game of its own. */
export const isTypedType = (type: string): boolean => type === "gap" || type === "fix";

/**
 * Exercises the student has not yet answered correctly come first, so ones just added to a lesson
 * (or still failing) always make the round; solved ones only fill the remaining places.
 */
export function pickGapRound<T extends { id: string }>(
  exercises: readonly T[],
  solvedIds: ReadonlySet<string>,
  size: number,
  rng: Rng = Math.random,
): T[] {
  const open = exercises.filter((exercise) => !solvedIds.has(exercise.id));
  const solved = exercises.filter((exercise) => solvedIds.has(exercise.id));
  return shuffle([...shuffle(open, rng), ...shuffle(solved, rng)].slice(0, size), rng);
}
