import { describe, expect, it } from "vitest";
import type { Question } from "@/features/games/types";
import { countAvailable, scopeCaption } from "./availability";

const words = [{ kind: "word" }, { kind: "idiom" }];
const shared = [{}, {}];
const ex = (type: Question["type"]) => ({ type, prompt: "", answers: [] as string[] });

describe("countAvailable", () => {
  it("has no verbs in a lesson without irregular verbs, even though the shared deck exists", () => {
    expect(countAvailable(words, [], shared, { hasLesson: true }).verbs).toBe(0);
  });

  it("counts a lesson's own verbs and keeps them out of the word games", () => {
    const counts = countAvailable([...words, { kind: "irregular_verb" }], [], shared, { hasLesson: true });
    expect(counts.verbs).toBe(1);
    expect(counts.items).toBe(2);
  });

  it("adds the shared deck when practising everything", () => {
    expect(countAvailable(words, [], shared, { hasLesson: false }).verbs).toBe(2);
  });

  it("separates reading from gap exercises", () => {
    const counts = countAvailable([], [ex("gap"), ex("fix"), ex("tfni"), ex("mc")], [], { hasLesson: true });
    expect(counts).toMatchObject({ exercises: 2, reading: 2 });
  });

  it("counts tiles and lists of steps for their own games, never as gaps, and only when they can be played", () => {
    const tile = { ...ex("sort"), answers: ["Yes"], options: ["Yes", "No"] };
    const steps = { ...ex("order"), answers: ["a", "b", "c"] };
    const counts = countAvailable([], [tile, { ...tile, answers: ["Maybe"] }, steps, { ...steps, answers: ["a", "b"] }], [], { hasLesson: true });
    expect(counts).toMatchObject({ exercises: 0, reading: 0, sorting: 1, ordering: 1 });
  });

  it("offers the sentence puzzle only when a sentence fits it (one gap, 4–12 words)", () => {
    const short = [{ type: "gap" as const, prompt: "He ___ tall.", answers: ["is"] }, { type: "fix" as const, prompt: "muscle", answers: ["muscle"] }];
    expect(countAvailable([], short, [], { hasLesson: true })).toMatchObject({ exercises: 2, sentences: 0 });
    const long = [{ type: "gap" as const, prompt: "She ___ to school every day.", answers: ["goes"] }];
    expect(countAvailable([], long, [], { hasLesson: true }).sentences).toBe(1);
  });
});

describe("countAvailable for sentence games", () => {
  it("counts only the exercises the puzzle and the transformations can use", () => {
    const counts = countAvailable(
      [],
      [
        { type: "gap", prompt: "I have never read such a boring book. NEVER → ___ such a boring book.", answers: ["Never have I read"] },
        { type: "gap", prompt: "mięsień → ___", answers: ["muscle"] },
        { type: "fix", prompt: "Never I have seen such a mess.", answers: ["Never have I seen such a mess."] },
      ],
      [],
      { hasLesson: true },
    );
    expect(counts).toMatchObject({ exercises: 3, sentences: 2, transformations: 1 });
  });
});

describe("scopeCaption", () => {
  it("shows due out of total", () => {
    expect(scopeCaption(10, 19)).toBe("10 do powtórki z 19");
  });
});
