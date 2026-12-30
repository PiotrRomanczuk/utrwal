import type { GameInfo } from "@/features/games/catalog";
import { isTypedType } from "@/features/games/logic/gaps";
import { isOrderable } from "@/features/games/logic/order";
import { isReadingType } from "@/features/games/logic/reading";
import { countSentences } from "@/features/games/logic/sentence";
import { isSortable } from "@/features/games/logic/sort";
import { parseTransformation } from "@/features/games/logic/transformations";
import type { Question } from "@/features/games/types";

type Kind = { kind: string };
type ExerciseType = { type: string } & Partial<Pick<Question, "prompt" | "answers" | "options">>;

const isGapOrFix = (exercise: ExerciseType): exercise is Pick<Question, "type" | "prompt" | "answers"> =>
  isTypedType(exercise.type) && typeof exercise.prompt === "string" && Array.isArray(exercise.answers);

/**
 * How much material each game source has in the chosen scope.
 * Sentence puzzle and transformations count only the gap / fix exercises they can use.
 * Irregular verbs follow the scope too: one lesson counts only its own verbs (the shared deck is for "Wszystko").
 */
export function countAvailable(
  items: readonly Kind[],
  exercises: readonly ExerciseType[],
  sharedVerbs: readonly unknown[],
  { hasLesson }: { hasLesson: boolean },
): Record<GameInfo["source"], number> {
  const ownVerbs = items.filter((item) => item.kind === "irregular_verb").length;
  return {
    items: items.length - ownVerbs,
    exercises: exercises.filter((exercise) => isTypedType(exercise.type)).length,
    reading: exercises.filter((exercise) => isReadingType(exercise.type)).length,
    sentences: countSentences(exercises.filter(isGapOrFix)),
    transformations: exercises.filter((exercise) => isGapOrFix(exercise) && parseTransformation(exercise) !== null).length,
    sorting: exercises.filter(isSortable).length,
    ordering: exercises.filter(isOrderable).length,
    verbs: hasLesson ? ownVerbs : ownVerbs + sharedVerbs.length,
  };
}

/** Tab caption: "10 do powtórki z 19" (due out of everything in that scope). */
export function scopeCaption(dueCount: number, totalCount: number): string {
  return `${dueCount} do powtórki z ${totalCount}`;
}
