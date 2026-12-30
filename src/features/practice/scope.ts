/**
 * Which lessons a game draws from. Without a choice the newest published lesson is
 * used, so a fresh student practises what was just taught, not the whole back catalogue.
 * `?lekcja=<id>` picks one lesson; `?zakres=wszystko` asks for every lesson.
 */
export const ALL_SCOPE = "wszystko";

type Lesson = { id: string };

export type PracticeScope<L extends Lesson> = {
  /** The lesson rounds are limited to; undefined means every published lesson. */
  lesson: L | undefined;
  /** True when the student (or a link) chose the scope rather than the default. */
  isExplicit: boolean;
  /** Query string (with "?") that reproduces this scope on another practice URL. */
  query: string;
};

export function resolvePracticeScope<L extends Lesson>(
  lessons: readonly L[],
  params: { lekcja?: string | string[]; zakres?: string | string[] },
): PracticeScope<L> {
  const lekcja = Array.isArray(params.lekcja) ? params.lekcja[0] : params.lekcja;
  const zakres = Array.isArray(params.zakres) ? params.zakres[0] : params.zakres;
  if (zakres === ALL_SCOPE) return { lesson: undefined, isExplicit: true, query: `?zakres=${ALL_SCOPE}` };
  const chosen = lekcja ? lessons.find((lesson) => lesson.id === lekcja) : undefined;
  if (chosen) return { lesson: chosen, isExplicit: true, query: `?lekcja=${chosen.id}` };
  const latest = lessons[0];
  if (!latest) return { lesson: undefined, isExplicit: false, query: "" };
  return { lesson: latest, isExplicit: false, query: `?lekcja=${latest.id}` };
}
