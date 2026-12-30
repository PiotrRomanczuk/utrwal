import { describe, expect, it } from "vitest";
import type { Question } from "../types";
import { buildSentenceRound, firstWordTile, fullSentence, isSentenceCorrect, scrambleWords, tileWords, wordsOf } from "./sentence";

const exercise = (over: Partial<Question>): Question => ({ id: "e1", type: "gap", prompt: "", answers: [], explanation: "", context: null, ...over });

describe("fullSentence", () => {
  it("fills the gap and drops the base-form hint", () => {
    expect(fullSentence(exercise({ prompt: "Never before ___ (I / see) such a crowded beach.", answers: ["have I seen", "had I seen"] }))).toBe("Never before have I seen such a crowded beach.");
  });

  it("keeps only the target of a transformation", () => {
    const prompt = "I have never read such a boring book. NEVER → ___ such a boring book.";
    expect(fullSentence(exercise({ prompt, answers: ["Never have I read"] }))).toBe("Never have I read such a boring book.");
  });

  it("takes the corrected sentence of a fix", () => {
    expect(fullSentence(exercise({ type: "fix", prompt: "Never I have seen such a mess.", answers: ["Never have I seen such a mess."] }))).toBe("Never have I seen such a mess.");
  });

  it("drops every bracket, not only the hint behind the gap", () => {
    expect(fullSentence(exercise({ prompt: "Ola is ___ sister. (I)", answers: ["my"] }))).toBe("Ola is my sister.");
    expect(fullSentence(exercise({ prompt: "She ___ (not / like) it (+) a lot.", answers: ["doesn't like"] }))).toBe("She doesn't like it a lot.");
    expect(tileWords(fullSentence(exercise({ prompt: "Ola is ___ sister. (I)", answers: ["my"] })) ?? "")).toEqual(["ola", "is", "my", "sister"]);
  });

  it("gives up without a single gap or for reading exercises", () => {
    expect(fullSentence(exercise({ prompt: "mięsień → muscle", answers: ["muscle"] }))).toBeNull();
    expect(fullSentence(exercise({ type: "tfni", prompt: "It rained.", answers: ["T"] }))).toBeNull();
  });
});

describe("sentence round", () => {
  it("scrambles into a different order with the same words", () => {
    const words = wordsOf("Never have I seen such a mess.");
    const mixed = scrambleWords(words);
    expect([...mixed].sort()).toEqual([...words].sort());
    expect(mixed.join(" ")).not.toBe(words.join(" "));
  });

  it("accepts the sentence whatever the capitals", () => {
    expect(isSentenceCorrect(["never", "have", "I", "seen", "it."], "Never have I seen it.")).toBe(true);
    expect(isSentenceCorrect(["Never", "I", "have", "seen", "it."], "Never have I seen it.")).toBe(false);
  });

  it("hides the first capital and the final full stop on the tiles", () => {
    expect(tileWords("Never have I seen such a mess.")).toEqual(["never", "have", "I", "seen", "such", "a", "mess"]);
    expect(tileWords("I wish I knew.")).toEqual(["I", "wish", "I", "knew"]);
    expect(isSentenceCorrect(["never", "have", "I", "seen", "such", "a", "mess"], "Never have I seen such a mess.")).toBe(true);
  });

  it("keeps a dash on the tile of the word before it", () => {
    const sentence = "I finished my homework – it took five minutes!";
    expect(tileWords(sentence)).toEqual(["I", "finished", "my", "homework\u00a0–", "it", "took", "five", "minutes!"]);
    expect(isSentenceCorrect(tileWords(sentence), sentence)).toBe(true);
  });

  it("keeps the question mark on the last tile", () => {
    expect(tileWords("Can you ride a horse?")).toEqual(["can", "you", "ride", "a", "horse?"]);
    expect(isSentenceCorrect(["can", "you", "ride", "a", "horse?"], "Can you ride a horse?")).toBe(true);
    expect(isSentenceCorrect(["you", "can", "ride", "a", "horse"], "Can you ride a horse?")).toBe(false);
  });

  it("accepts any answer of a fix exercise made of the same tiles", () => {
    const fix = exercise({
      type: "fix",
      prompt: "In my room is a big bed.",
      answers: ["There is a big bed in my room.", "There's a big bed in my room.", "In my room there is a big bed.", "In my room there's a big bed."],
    });
    const [question] = buildSentenceRound([fix], 1);
    expect(question.alternatives).toEqual(["In my room there is a big bed."]);
    const assembled = ["in", "my", "room", "there", "is", "a", "big", "bed."];
    expect(isSentenceCorrect(assembled, question.answer, question.alternatives)).toBe(true);
    expect(isSentenceCorrect(assembled, question.answer)).toBe(false);
  });

  it("points the hint at the first word", () => {
    expect(firstWordTile(["I", "never", "have"], "Never have I.")).toBe(1);
  });

  it("skips sentences that are too short or too long", () => {
    const round = buildSentenceRound(
      [
        exercise({ id: "short", prompt: "No ___ than.", answers: ["sooner"] }),
        exercise({ id: "ok", prompt: "Hardly ___ (we / sit) down when the phone rang.", answers: ["had we sat"] }),
        exercise({ id: "long", type: "fix", answers: ["A Swedish company is building a new estate in an old industrial zone in Stockholm."] }),
      ],
      10,
    );
    expect(round.map((question) => question.exerciseId)).toEqual(["ok"]);
    expect(round[0].words).toHaveLength(9);
  });
});
