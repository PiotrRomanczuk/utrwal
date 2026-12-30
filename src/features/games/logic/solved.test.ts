import { describe, expect, it } from "vitest";
import { solvedIdsFrom } from "./solved";

describe("solvedIdsFrom", () => {
  it("ignores a correct sentence-puzzle attempt but counts the same one from Luki", () => {
    expect([...solvedIdsFrom([{ exerciseId: "e1", game: "ukladanka" }])]).toEqual([]);
    expect([...solvedIdsFrom([{ exerciseId: "e1", game: "luki" }])]).toEqual(["e1"]);
  });

  it("ignores a correct timed-transformation attempt on the same gap exercise", () => {
    expect(solvedIdsFrom([{ exerciseId: "e1", game: "transformacje" }]).size).toBe(0);
  });

  it("skips attempts without an exercise", () => {
    expect(solvedIdsFrom([{ exerciseId: null, game: "luki" }]).size).toBe(0);
  });
});
