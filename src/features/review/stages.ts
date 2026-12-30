import "server-only";
import { getPracticeItems, getProgressMap } from "@/db/queries/student";
import { buildRound } from "@/features/games/build-round";
import { roundLength, type RoundData } from "@/features/games/rounds";
import { isDue } from "@/lib/leitner";
import { REVIEW_STAGES } from "./sizing";

export { REVIEW_STAGES };

async function dueItemIds(studentId: string): Promise<Set<string>> {
  const [items, progress] = await Promise.all([getPracticeItems(studentId), getProgressMap(studentId)]);
  const now = new Date();
  return new Set(items.filter((item) => isDue(progress.get(item.id), now)).map((item) => item.id));
}

/** The first stage from `from` on that has something to practise, or null when the review is over. */
export async function buildReviewStage(studentId: string, from: number): Promise<{ index: number; round: RoundData } | null> {
  const due = await dueItemIds(studentId);
  for (let index = Math.max(0, from); index < REVIEW_STAGES.length; index += 1) {
    const { game, size } = REVIEW_STAGES[index];
    // Prefer words that are due today; fall back to everything when too few are due for this game.
    const dueRound = due.size && game !== "luki" ? await buildRound(game, studentId, undefined, { size, onlyIds: due }) : null;
    const round = dueRound && roundLength(dueRound) > 0 ? dueRound : await buildRound(game, studentId, undefined, { size });
    if (roundLength(round) > 0) return { index, round };
  }
  return null;
}
