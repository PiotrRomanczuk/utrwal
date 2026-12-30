import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { checkLesson } from "./lesson-check";
import { lessonImport } from "./lesson-schema";

const base = lessonImport.parse({ lessonDate: "2026-10-09", title: "T", notesMd: "x", tasks: ["Zadanie"] });

function withItems(items: Array<{ en: string; pl: string; kind?: "word" | "idiom" | "irregular_verb" }>) {
  return lessonImport.parse({ ...base, items: items.map((item) => ({ kind: "word", ...item })) });
}

describe("checkLesson", () => {
  it("passes the example lesson without warnings", () => {
    const raw = JSON.parse(readFileSync("examples/seed/student-2-kitchen.json", "utf8"));
    const result = checkLesson(lessonImport.parse(raw));
    expect(result.warnings).toEqual([]);
    expect(result.stats.idioms).toBe(2);
    expect(result.stats.gaps + result.stats.fixes).toBe(5);
  });

  it("warns when the quiz would be empty", () => {
    const { warnings } = checkLesson(withItems([{ en: "cat", pl: "kot" }]));
    expect(warnings.some((warning) => warning.startsWith("Quiz"))).toBe(true);
  });

  it("flags duplicate words and ambiguous translations", () => {
    const { warnings } = checkLesson(
      withItems([
        { en: "big", pl: "duży" },
        { en: "Big", pl: "wielki" },
        { en: "large", pl: "duży" },
      ]),
    );
    expect(warnings).toContain("Powtórzone słówko: „Big”.");
    expect(warnings.some((warning) => warning.includes("„duży”"))).toBe(true);
  });

  it("counts only single short words for spelling", () => {
    const { stats } = checkLesson(
      withItems([
        { en: "batch", pl: "partia" },
        { en: "taste buds", pl: "kubki smakowe" },
        { en: "cut the mustard", pl: "sprostać", kind: "idiom" },
      ]),
    );
    expect(stats.spellingWords).toBe(1);
  });

  it("catches broken exercises and words from earlier lessons", () => {
    const lesson = lessonImport.parse({
      ...withItems([{ en: "launch", pl: "start" }]),
      exercises: [
        { type: "gap", prompt: "She likes cats.", answers: ["likes"] },
        { type: "fix", prompt: "She doesn't like cats.", answers: ["She does not like cats."] },
      ],
    });
    const { warnings } = checkLesson(lesson, ["Launch"]);
    expect(warnings).toContain("Luka bez „___”: „She likes cats.”.");
    expect(warnings).toContain("Zdanie do poprawy jest już poprawne: „She doesn't like cats.”.");
    expect(warnings).toContain("„launch” było już w poprzedniej lekcji.");
  });
});
