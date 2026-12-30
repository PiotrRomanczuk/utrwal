import { describe, expect, it } from "vitest";
import { hasMaturaBook, levelSummary, trackLabel, type SkillLevel } from "./levels";

const all = (level: SkillLevel["level"]): SkillLevel[] =>
  (["grammar", "vocabulary", "reading", "listening", "writing", "speaking"] as const).map((skill) => ({ skill, level }));

describe("levelSummary", () => {
  it("is empty when no level is set", () => {
    expect(levelSummary([])).toBe("");
  });

  it("names one level when every skill has it", () => {
    expect(levelSummary(all("A2"))).toBe("A2");
  });

  it("lists the skills that differ from the most common level, in skill order", () => {
    const levels = all("B2").map((entry) => (entry.skill === "writing" ? { ...entry, level: "B1" as const } : entry));
    expect(levelSummary(levels)).toBe("B2 · pisanie B1");
    const mixed: SkillLevel[] = [
      { skill: "speaking", level: "B1" },
      { skill: "grammar", level: "A2" },
      { skill: "reading", level: "A2" },
    ];
    expect(levelSummary(mixed)).toBe("A2 · mówienie B1");
  });

  it("breaks a tie towards the lower level", () => {
    expect(levelSummary([{ skill: "grammar", level: "B1" }, { skill: "writing", level: "A2" }])).toBe("A2 · gramatyka B1");
  });
});

describe("hasMaturaBook", () => {
  it("needs the extended-matura track and an exam date", () => {
    expect(hasMaturaBook({ track: "matura-r", examDate: "2027-05-07" })).toBe(true);
    expect(hasMaturaBook({ track: "matura-r", examDate: null })).toBe(false);
    expect(hasMaturaBook({ track: "e8", examDate: "2027-05-25" })).toBe(false);
  });
});

describe("trackLabel", () => {
  it("returns the Polish name", () => {
    expect(trackLabel("e8")).toBe("egzamin ósmoklasisty");
  });
});
