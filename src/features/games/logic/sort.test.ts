import { describe, expect, it } from "vitest";
import { createRng } from "@/lib/shuffle";
import type { Question } from "../types";
import { boardAt, buildSortRound, isSortable, toBoards } from "./sort";

const tile = (id: string, group = "Yes", context = "Q1", options = ["Yes", "No"]): Question => ({ id, type: "sort", prompt: `tile ${id}`, answers: [group], explanation: "", context, options });
const many = (count: number, context: string) => Array.from({ length: count }, (_, index) => tile(`${context}-${index}`, index % 2 ? "Yes" : "No", context));
const sizes = (questions: Question[], seed = 1) => buildSortRound(questions, 10, createRng(seed)).map((board) => board.tiles.length);

describe("sorting boards", () => {
  it("puts tiles with the same question and groups on one board", () => {
    const boards = toBoards([tile("a"), tile("b", "No"), tile("c", "Yes", "Q2"), tile("d", "Maybe", "Q1", ["Yes", "Maybe"])]);
    expect(boards.map((board) => [board.question, board.tiles.map(({ id, group }) => [id, group])])).toEqual([
      ["Q1", [["a", 0], ["b", 1]]],
      ["Q2", [["c", 0]]],
      ["Q1", [["d", 1]]],
    ]);
  });

  it("leaves out a tile whose group is not on the board, and boards with too few or too many groups", () => {
    expect(isSortable(tile("a", "Maybe"))).toBe(false);
    expect(isSortable(tile("a", "Yes", "Q", ["Yes"]))).toBe(false);
    expect(isSortable(tile("a", "1", "Q", ["1", "2", "3", "4", "5", "6"]))).toBe(false);
    expect(isSortable({ ...tile("a"), type: "mc" })).toBe(false);
    expect(buildSortRound([tile("a", "Maybe")], 10)).toEqual([]);
  });

  it("draws at most eight tiles of a long list and never a board that would overfill the round", () => {
    expect(sizes(many(30, "Q"))).toEqual([8]);
    expect(sizes([...many(8, "A"), ...many(8, "B")])).toEqual([8]);
    expect(sizes([...many(5, "A"), ...many(5, "B"), ...many(5, "C")])).toEqual([5, 5]);
  });

  it("keeps a board of one tile playable, so a single mistake can be repeated", () => {
    expect(sizes([tile("a")])).toEqual([1]);
  });

  it("finds the board from the number of tiles left behind", () => {
    const boards = toBoards([...many(3, "A"), ...many(2, "B")]);
    expect([0, 2, 3, 4, 5].map((index) => boardAt(boards, index))).toEqual([0, 0, 1, 1, -1]);
  });
});
