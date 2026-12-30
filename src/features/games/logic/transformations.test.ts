import { describe, expect, it } from "vitest";
import type { Question } from "../types";
import { checkAnswer, isPassing, plainItem } from "@/features/matura/check";
import { buildTransformationRound, countWords, formatClock, isKeywordGiven, judgeTransformation, parseTransformation, summarisePace } from "./transformations";

const exercise = (over: Partial<Question>): Question => ({ id: "e1", type: "gap", prompt: "", answers: ["x"], explanation: "", context: null, ...over });
const NEVER = "I have never read such a boring book. NEVER → ___ such a boring book.";

describe("parseTransformation", () => {
  it("splits source, key word and target", () => {
    expect(parseTransformation(exercise({ prompt: NEVER }))).toEqual({ source: "I have never read such a boring book.", keyword: "NEVER", target: "___ such a boring book." });
  });

  it("keeps a target that already starts the answer", () => {
    const parsed = parseTransformation(exercise({ prompt: "As soon as I left, it rained. SOONER → No sooner ___ (I / leave) than it rained." }));
    expect(parsed?.keyword).toBe("SOONER");
    expect(parsed?.target).toBe("No sooner ___ (I / leave) than it rained.");
  });

  it("rejects ordinary gaps, vocabulary arrows and fixes", () => {
    expect(parseTransformation(exercise({ prompt: "Rarely ___ (she / eat) meat." }))).toBeNull();
    expect(parseTransformation(exercise({ prompt: "mięsień → ___" }))).toBeNull();
    expect(parseTransformation(exercise({ type: "fix", prompt: NEVER }))).toBeNull();
  });
});

describe("transformation round", () => {
  it("takes only transformations", () => {
    const round = buildTransformationRound([exercise({ id: "gap", prompt: "I wish I ___ (know)." }), exercise({ id: "t", prompt: NEVER, answers: ["Never have I read"] })], 10);
    expect(round.map((question) => question.exerciseId)).toEqual(["t"]);
  });

  it("notices a key word already printed in the target", () => {
    expect(isKeywordGiven({ keyword: "LITTLE", target: "Little ___ (she / know) that it was hard." })).toBe(true);
    expect(isKeywordGiven({ keyword: "NEVER", target: "___ such a boring book." })).toBe(false);
    expect(isKeywordGiven({ keyword: "KNOW", target: "Little ___ (she / know) that it was hard." })).toBe(false);
  });

  it("counts words and formats the clock", () => {
    expect(countWords("  Never have  I read ")).toBe(4);
    expect(formatClock(75)).toBe("1:15");
    expect(formatClock(9)).toBe("0:09");
  });

  it("sums up the pace of timed sentences only", () => {
    expect(summarisePace([{ label: "a", seconds: 60 }, { label: "b", seconds: 90 }, { label: "c" }])).toEqual({ total: 150, average: 75, slowest: { label: "b", seconds: 90 } });
    expect(summarisePace([{ label: "a" }])).toBeNull();
  });
});

describe("judgeTransformation", () => {
  const question = { answers: ["never been to", "have never been to"] };

  it("passes a typo as close when spelling is tolerated, exactly as the matura check does", () => {
    const matura = checkAnswer(plainItem(question.answers), "nveer been to", true);
    expect(matura.verdict).toBe("spelling");
    expect(judgeTransformation(question, "nveer been to", true)).toEqual({ isCorrect: isPassing(matura.verdict), isClose: true });
  });

  it("without tolerance the same typo is wrong, but close", () => {
    expect(judgeTransformation(question, "nveer been to", false)).toEqual({ isCorrect: false, isClose: true });
  });

  it("an exact answer is correct and not close; a different word is wrong even with tolerance", () => {
    expect(judgeTransformation(question, "Never been to.", true)).toEqual({ isCorrect: true, isClose: false });
    expect(judgeTransformation(question, "never gone to", true)).toEqual({ isCorrect: false, isClose: false });
  });
});
