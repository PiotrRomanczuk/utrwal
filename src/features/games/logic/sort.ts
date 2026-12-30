import { shuffle, type Rng } from "@/lib/shuffle";
import type { Question } from "../types";

/** Groups on one board: fewer is not a choice, more do not fit a screen or the number keys comfortably. */
export const SORT_GROUPS = { min: 2, max: 5 } as const;
/** Tiles on one board; a longer list is drawn from, so every round shows a different part of it. */
export const BOARD_TILES = 8;
/** Whole boards only, so a round may run a little over the usual size. */
const ROUND_TILES_MAX = 12;

export type SortTile = { id: string; text: string; /** Position in the board's `groups`. */ group: number; explanation: string };
export type SortBoard = { question: string; groups: string[]; tiles: SortTile[] };

type SortSource = Pick<Question, "id" | "prompt" | "answers" | "explanation" | "context" | "options">;
type SortShape = { type: string } & Partial<Pick<Question, "answers" | "options">>;

/** A tile is playable when its answer is one of its own groups. */
export function isSortable({ type, answers = [], options = [] }: SortShape): boolean {
  return type === "sort" && options.length >= SORT_GROUPS.min && options.length <= SORT_GROUPS.max && options.includes(answers[0]);
}

/** Tiles that share the question and the groups lie on one board. */
export function toBoards(questions: readonly SortSource[]): SortBoard[] {
  const boards = new Map<string, SortBoard>();
  for (const { id, prompt, answers, explanation, context, options = [] } of questions) {
    const key = JSON.stringify([context, options]);
    const board = boards.get(key) ?? { question: context ?? "", groups: options, tiles: [] };
    board.tiles.push({ id, text: prompt, group: options.indexOf(answers[0]), explanation });
    boards.set(key, board);
  }
  return [...boards.values()];
}

/** Shuffled boards with shuffled tiles, as many whole boards as fit (always at least one). Groups keep the author's order. */
export function buildSortRound(questions: readonly Question[], size: number, rng: Rng = Math.random): SortBoard[] {
  const drawn = shuffle(toBoards(questions.filter(isSortable)), rng).map((board) => ({ ...board, tiles: shuffle(board.tiles, rng).slice(0, BOARD_TILES) }));
  const round: SortBoard[] = [];
  let used = 0;
  for (const board of drawn) {
    if (used >= size || (used > 0 && used + board.tiles.length > ROUND_TILES_MAX)) continue;
    round.push(board);
    used += board.tiles.length;
  }
  return round;
}

/** The board the round is on, found from how many tiles were already left behind. */
export function boardAt(boards: readonly SortBoard[], tileIndex: number): number {
  let end = 0;
  return boards.findIndex((board) => {
    end += board.tiles.length;
    return tileIndex < end;
  });
}
