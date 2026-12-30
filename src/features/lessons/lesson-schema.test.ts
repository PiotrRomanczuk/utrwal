import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { exerciseInput, importToDraft, lessonDraft, lessonImport } from "./lesson-schema";

describe("lesson import schema", () => {
  it("accepts the seed lessons and turns string tasks into task rows", () => {
    for (const file of ["student-1-weather.json", "student-2-kitchen.json"]) {
      const parsed = lessonImport.parse(JSON.parse(readFileSync(`examples/seed/${file}`, "utf8")));
      const draft = importToDraft(parsed);
      expect(lessonDraft.safeParse(draft).success).toBe(true);
      expect(draft.tasks.every((task) => typeof task.text === "string")).toBe(true);
    }
  });

  it("fills defaults for a minimal payload", () => {
    const parsed = lessonImport.parse({ lessonDate: "2026-10-07" });
    expect(parsed).toMatchObject({ title: "", planMd: "", rationaleMd: "", items: [], exercises: [], tasks: [] });
  });

  it("carries the teacher-only plan and rationale into the draft", () => {
    const parsed = lessonImport.parse({ lessonDate: "2026-10-28", planMd: "1. Rozgrzewka (5 min)", rationaleMd: "Krok 3 programu" });
    const draft = importToDraft(parsed);
    expect(draft).toMatchObject({ planMd: "1. Rozgrzewka (5 min)", rationaleMd: "Krok 3 programu" });
    expect(lessonDraft.safeParse(draft).success).toBe(true);
    // Older editor payloads without the fields stay valid and leave the stored plan alone.
    expect(lessonDraft.parse({ ...draft, planMd: undefined, rationaleMd: undefined }).planMd).toBeUndefined();
  });

  it("rejects a bad date and an exercise without answers", () => {
    expect(lessonImport.safeParse({ lessonDate: "7.10.2026" }).success).toBe(false);
    const withExercise = { lessonDate: "2026-10-07", exercises: [{ type: "gap", prompt: "If it ___", answers: [] }] };
    expect(lessonImport.safeParse(withExercise).success).toBe(false);
  });

  it("takes a sorting tile whose answer is one of its different groups", () => {
    const tile = { type: "sort", prompt: "luggage", context: "Countable?", options: ["Yes", "No"], answers: ["No"] };
    expect(exerciseInput.safeParse(tile).success).toBe(true);
    for (const wrong of [{ answers: ["Maybe"] }, { options: ["No"] }, { options: ["No", "No"] }, { context: null }]) expect(exerciseInput.safeParse({ ...tile, ...wrong }).success).toBe(false);
  });

  it("takes three to nine steps in an order exercise", () => {
    const steps = (count: number) => exerciseInput.safeParse({ type: "order", prompt: "Tea", answers: Array.from({ length: count }, (_, index) => `s${index}`) }).success;
    expect([2, 3, 9, 10].map(steps)).toEqual([false, true, true, false]);
  });

  it("accepts an A–D question about a text and rejects one without four options or with a non-letter answer", () => {
    const question = { type: "mc", prompt: "6.1. The narrator", answers: ["B"], context: "THE MINE …", options: ["a", "b", "c", "d"] };
    expect(lessonImport.parse({ lessonDate: "2026-10-28", exercises: [question] }).exercises[0].options).toEqual(["a", "b", "c", "d"]);
    expect(lessonImport.safeParse({ lessonDate: "2026-10-28", exercises: [{ ...question, options: ["a", "b"] }] }).success).toBe(false);
    expect(lessonImport.safeParse({ lessonDate: "2026-10-28", exercises: [{ ...question, answers: ["b"] }] }).success).toBe(false);
    expect(lessonImport.safeParse({ lessonDate: "2026-10-28", exercises: [{ ...question, context: null }] }).success).toBe(false);
  });

  it("turns empty optional fields into null", () => {
    const parsed = lessonImport.parse({
      lessonDate: "2026-10-07",
      items: [{ kind: "word", en: "batch", pl: "partia", example: "  " }],
    });
    expect(parsed.items[0].example).toBeNull();
  });
});
