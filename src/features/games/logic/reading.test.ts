import { describe, expect, it } from "vitest";
import { lessonImport } from "@/features/lessons/lesson-schema";
import { checkLesson } from "@/features/lessons/lesson-check";
import { choiceLabel, groupByText, isReadingType, isSameText, readingChoices, takeWholeTexts } from "./reading";

const statement = (prompt: string, answer: string, context: string | null = "Tom lives in Leeds.") => ({
  type: "tfni" as const,
  prompt,
  answers: [answer],
  explanation: "W tekście: Leeds.",
  context,
});

describe("true / false / not in the text", () => {
  it("keeps statements of one text together, in the order texts first appear", () => {
    const rows = [
      { id: 1, context: "A" },
      { id: 2, context: "B" },
      { id: 3, context: "A" },
      { id: 4, context: "B" },
    ];
    expect(groupByText(rows).map((row) => row.id)).toEqual([1, 3, 2, 4]);
  });

  it("accepts T, F and NI with a text, and rejects anything else", () => {
    const ok = lessonImport.safeParse({ lessonDate: "2026-10-11", exercises: [statement("Tom lives in Leeds.", "T")] });
    expect(ok.success).toBe(true);
    expect(lessonImport.safeParse({ lessonDate: "2026-10-11", exercises: [statement("x", "True")] }).success).toBe(false);
    expect(lessonImport.safeParse({ lessonDate: "2026-10-11", exercises: [statement("x", "T", null)] }).success).toBe(false);
    expect(lessonImport.safeParse({ lessonDate: "2026-10-11", exercises: [{ ...statement("x", "T"), answers: ["T", "F"] }] }).success).toBe(false);
  });

  it("counts statements and warns when every answer is the same", () => {
    const lesson = lessonImport.parse({
      lessonDate: "2026-10-11",
      exercises: [statement("a", "T"), statement("b", "T"), { ...statement("c", "T"), explanation: "" }],
    });
    const { stats, warnings } = checkLesson(lesson);
    expect(stats.statements).toBe(3);
    expect(warnings).toEqual(expect.arrayContaining([expect.stringMatching(/tę samą odpowiedź \(T\)/), expect.stringMatching(/bez wyjaśnienia: „c”/)]));
    expect(warnings).toEqual(expect.arrayContaining([expect.stringMatching(/gra „Luki” będzie pusta/)]));
  });
});

describe("isSameText", () => {
  const rows = [{ context: "A" }, { context: "A" }, { context: "B" }, { context: null }, { context: null }];

  it("is false for the first statement and when the text changes", () => {
    expect(isSameText(rows, 0)).toBe(false);
    expect(isSameText(rows, 2)).toBe(false);
  });

  it("is true for a follow-up statement about the same text", () => {
    expect(isSameText(rows, 1)).toBe(true);
  });

  it("is false without a text", () => {
    expect(isSameText(rows, 4)).toBe(false);
  });
});

describe("reading choices", () => {
  it("offers T / F / BI for a statement and the paper options keyed A–D for an mc question", () => {
    expect(readingChoices({ type: "tfni" }).map((choice) => choice.key)).toEqual(["T", "F", "BI"]);
    const mc = { type: "mc", options: ["one", "two", "three", "four"] };
    expect(readingChoices(mc)).toEqual([
      { value: "A", label: "one", key: "A" },
      { value: "B", label: "two", key: "B" },
      { value: "C", label: "three", key: "C" },
      { value: "D", label: "four", key: "D" },
    ]);
    expect(choiceLabel(mc, "B")).toBe("B. two");
    expect(choiceLabel({ type: "tfni" }, "NI")).toBe("Brak informacji");
  });
  it("treats tfni and mc as reading questions, never gaps", () => {
    expect(["gap", "fix", "tfni", "mc"].filter(isReadingType)).toEqual(["tfni", "mc"]);
  });
});

describe("takeWholeTexts", () => {
  const q = (context: string, n: number) => Array.from({ length: n }, () => ({ context }));
  it("keeps every question of a text and stops before a text that would not fit", () => {
    expect(takeWholeTexts([...q("one", 8), ...q("two", 7)], 20)).toHaveLength(15);
    expect(takeWholeTexts([...q("one", 8), ...q("two", 7), ...q("three", 6)], 20).map((entry) => entry.context)).not.toContain("three");
  });
  it("always gives the first text whole, even when it is longer than the limit", () => {
    expect(takeWholeTexts(q("long", 25), 20)).toHaveLength(25);
  });
});
