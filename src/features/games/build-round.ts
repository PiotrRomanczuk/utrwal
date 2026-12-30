import "server-only";
import {
  getPracticeExercises,
  getPracticeItems,
  getProgressMap,
  getSharedVerbs,
} from "@/db/queries/student";
import { getSolvedExerciseIds } from "@/db/queries/solved-exercises";
import { ROUND_SIZE, type GameSlug } from "./catalog";
import { READING_TYPES } from "./logic/reading";
import { buildTransformationRound } from "./logic/transformations";
import { buildScopedVerbRound } from "./logic/verbs";
import { buildCardRound, buildQuestionRound, type RoundData } from "./rounds";
import { toCards } from "./subjects/english";

export type RoundOptions = {
  size?: number;
  /** Only these items or exercises become questions ("Powtórz błędne", daily review). */
  onlyIds?: ReadonlySet<string>;
};

/** Games whose round can be narrowed to chosen questions; pair games need a full board. */
export const RETRYABLE_GAMES: readonly GameSlug[] = ["fiszki", "quiz", "luki", "pisownia", "dyktando", "czasowniki", "prawda-falsz", "ukladanka", "transformacje", "sortowanie", "kolejnosc"];

/**
 * Loads a student's English material and turns it into a round (`rounds.ts` does the drawing, for any topic).
 * Rounds are drawn on the server so the first render and hydration agree.
 */
export async function buildRound(
  game: GameSlug,
  studentId: string,
  lessonId?: string,
  { size = ROUND_SIZE, onlyIds }: RoundOptions = {},
): Promise<RoundData> {
  const isPicked = (id: string) => !onlyIds || onlyIds.has(id);
  const questionsOf = async (types: Parameters<typeof getPracticeExercises>[2]) =>
    (await getPracticeExercises(studentId, lessonId, types)).filter((exercise) => isPicked(exercise.id));

  switch (game) {
    case "luki": {
      const [questions, solvedIds] = await Promise.all([questionsOf(["gap", "fix"]), getSolvedExerciseIds(studentId)]);
      return buildQuestionRound(game, questions, { size, solvedIds });
    }
    case "ukladanka":
      return buildQuestionRound(game, await questionsOf(["gap", "fix"]), { size });
    case "prawda-falsz":
      return buildQuestionRound(game, await questionsOf([...READING_TYPES]), { size });
    case "sortowanie":
      return buildQuestionRound(game, await questionsOf(["sort"]), { size });
    case "kolejnosc":
      return buildQuestionRound(game, await questionsOf(["order"]), { size });
    case "transformacje":
      return { game, questions: buildTransformationRound(await questionsOf(["gap"]), size) };
    case "czasowniki": {
      // One lesson: only its verbs. All lessons (or a lesson without verbs): own verbs first, the shared deck fills up.
      const [shared, own] = await Promise.all([getSharedVerbs(), getPracticeItems(studentId, lessonId)]);
      const picked = [own, shared].map((verbs) => verbs.filter((item) => isPicked(item.id)));
      return { game, questions: buildScopedVerbRound(picked[0], picked[1], size, { hasLesson: Boolean(lessonId) }) };
    }
    default: {
      const cards = toCards(await getPracticeItems(studentId, lessonId));
      const progress = game === "fiszki" ? await getProgressMap(studentId) : undefined;
      return buildCardRound(game, cards, { size, isPicked, progress });
    }
  }
}
