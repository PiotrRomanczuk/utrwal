export type SeedLessonKey = { lessonDate: string; title: string };

const keyOf = (lesson: SeedLessonKey) => `${lesson.lessonDate}\u0000${lesson.title.trim()}`;

/**
 * `npm run db:seed` resets the sample student's lessons. A real student may have the same first name, so the seed
 * may only replace lessons it created itself: the same date AND title, and no more of them.
 * Returns why the reset must not run, or null when the existing lessons are only the seed's own.
 */
export function seedResetBlocker(existing: readonly SeedLessonKey[], seed: readonly SeedLessonKey[]): string | null {
  const own = new Set(seed.map(keyOf));
  const foreign = [...new Set(existing.filter((lesson) => !own.has(keyOf(lesson))).map((lesson) => `${lesson.lessonDate} "${lesson.title}"`))].sort();
  if (foreign.length > 0) return `lessons the seed does not create: ${foreign.join(", ")}`;
  if (existing.length > seed.length) return `${existing.length} lessons, while the seed creates only ${seed.length}`;
  return null;
}

/**
 * The seed deletes the shared irregular verbs and re-inserts them; the foreign keys cascade to progress and
 * attempts. `foreignRows` = those rows owned by students the seed does not create.
 */
export function seedVerbsBlocker(foreignRows: number): string | null {
  if (foreignRows <= 0) return null;
  return `${foreignRows} progress/attempt rows of other students on the shared verbs (deleting the verbs would cascade to them)`;
}
