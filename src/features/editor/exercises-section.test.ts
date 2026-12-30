import { describe, expect, it } from "vitest";
import { emptyExercise } from "./draft";
import { toBlocks } from "./exercises-section";

describe("toBlocks", () => {
  it("shows consecutive true/false statements about one text as one block", () => {
    const text = "Maja has a phone.";
    const rows = [emptyExercise("gap"), emptyExercise("tfni", text), emptyExercise("tfni", text), emptyExercise("tfni", "Another text."), emptyExercise("fix")];
    expect(toBlocks(rows).map((block) => ("rows" in block ? `${block.kind}×${block.rows.length}` : block.row.type))).toEqual(["gap", "tfni×2", "tfni×1", "fix"]);
  });
  it("keeps A–D questions in the same block as the statements about their text", () => {
    const text = "THE MINE …";
    const rows = [emptyExercise("tfni", text), emptyExercise("mc", text), emptyExercise("mc", text), emptyExercise("gap")];
    expect(toBlocks(rows).map((block) => ("rows" in block ? block.rows.map((row) => row.type).join("+") : block.row.type))).toEqual(["tfni+mc+mc", "gap"]);
  });
  it("keeps the tiles of one sorting board together and starts a new block when the question or the groups change", () => {
    const tile = (context: string, options = ["Yes", "No"]) => ({ ...emptyExercise("sort", context), options });
    const rows = [tile("A?"), tile("A?"), tile("A?", ["Yes", "Maybe"]), tile("B?"), emptyExercise("order")];
    expect(toBlocks(rows).map((block) => ("rows" in block ? block.rows.length : block.row.type))).toEqual([2, 1, 1, "order"]);
  });
});
