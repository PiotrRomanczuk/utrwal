import { describe, expect, it } from "vitest";
import { QUESTIONS, stageOf } from "./bank";
import { PLACEMENT_LEVELS, type PlacementLevel } from "./levels";
import { gradePlacement, PASS_MARK } from "./scoring";

const right = (lvl: PlacementLevel) => stageOf(lvl).map((entry) => ({ id: entry.id, answer: entry.answer }));
const blank = (lvl: PlacementLevel) => stageOf(lvl).map((entry) => ({ id: entry.id, answer: "" }));

describe("placement questions", () => {
  it("has at most 15 questions: three per level, two grammar and one vocabulary, unique ids", () => {
    expect(QUESTIONS.length).toBeLessThanOrEqual(15);
    expect(new Set(QUESTIONS.map((entry) => entry.id)).size).toBe(QUESTIONS.length);
    for (const lvl of PLACEMENT_LEVELS) {
      expect(stageOf(lvl).map((entry) => entry.skill).sort()).toEqual(["grammar", "grammar", "vocabulary"]);
    }
  });
});

describe("gradePlacement", () => {
  it("climbs while levels pass and stops at the first failed one", () => {
    const result = gradePlacement([...right("A1"), ...right("A2"), ...blank("B1"), ...right("B2")]);
    expect(result.level).toBe("A2");
    expect(result.answered).toBe(9);
    expect(result.mistakes).toHaveLength(3);
  });

  it("passes a level with exactly the pass mark", () => {
    const pass = right("A1").map((entry, index) => (index < PASS_MARK ? entry : { ...entry, answer: "x" }));
    expect(gradePlacement(pass).level).toBe("A1");
    const fail = right("A1").map((entry, index) => (index < PASS_MARK - 1 ? entry : { ...entry, answer: "x" }));
    expect(gradePlacement(fail).level).toBeNull();
  });

  it("ignores a level that was not finished and reaches C1 with everything right", () => {
    expect(gradePlacement([...right("A1"), right("A2")[0]]).level).toBe("A1");
    expect(gradePlacement(PLACEMENT_LEVELS.flatMap(right)).level).toBe("C1");
  });
});
