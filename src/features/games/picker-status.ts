import type { GameSlug } from "./catalog";

export type RoundSummary = { game: GameSlug; score: number; total: number; rounds: number; occurredAt: Date };
export type HomeworkLink = { game: GameSlug; isDone: boolean };

export type GameStatus = {
  /** done = every answer right in the last round; started = played, still has mistakes; todo = never played. */
  state: "done" | "started" | "todo";
  /** "8/10 · dziś", "10/10 · wczoraj", "Nie zaczęte"; the second line of the row. */
  label: string;
  homework: "done" | "open" | null;
};

/** What the picker shows next to a game: last result in this scope and whether homework points at it. */
export function gameStatus(game: GameSlug, rounds: RoundSummary[], homework: HomeworkLink[], now: Date = new Date()): GameStatus {
  const task = homework.find((link) => link.game === game);
  const last = rounds.find((round) => round.game === game);
  const homeworkState = task ? (task.isDone ? "done" : "open") : null;
  if (!last) return { state: "todo", label: "Nie zaczęte", homework: homeworkState };
  const isClean = last.total > 0 && last.score === last.total;
  return { state: isClean ? "done" : "started", label: `${last.score}/${last.total} · ${whenLabel(last.occurredAt, now)}`, homework: homeworkState };
}

function whenLabel(date: Date, now: Date): string {
  const days = Math.floor((startOfDay(now) - startOfDay(date)) / 86_400_000);
  if (days <= 0) return "dziś";
  if (days === 1) return "wczoraj";
  return `${days} dni temu`;
}

function startOfDay(date: Date): number {
  return new Date(date).setHours(0, 0, 0, 0);
}
