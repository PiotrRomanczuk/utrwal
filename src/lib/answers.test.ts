import { describe, expect, it } from "vitest";
import { isAnswerCorrect, isNearMiss, isVerbFormCorrect, normalizeAnswer } from "./answers";

describe("normalizeAnswer", () => {
  it("ignores case, outer spaces and final punctuation", () => {
    expect(normalizeAnswer("  She Doesn't like cats. ")).toBe("she does not like cats");
  });

  it("treats curly and straight apostrophes alike", () => {
    expect(normalizeAnswer("She doesn’t")).toBe(normalizeAnswer("She doesn't"));
  });

  it("expands contractions so both spellings match", () => {
    expect(normalizeAnswer("I won't go")).toBe("i will not go");
    expect(normalizeAnswer("We're here")).toBe("we are here");
  });
});

describe("isAnswerCorrect", () => {
  it("accepts any listed variant", () => {
    expect(isAnswerCorrect("she has broken her arm", ["She has broken her arm.", "She's broken her arm."])).toBe(true);
  });

  it("rejects an empty answer and a wrong word", () => {
    expect(isAnswerCorrect("   ", ["rains"])).toBe(false);
    expect(isAnswerCorrect("rain", ["rains"])).toBe(false);
  });
});

describe("isVerbFormCorrect", () => {
  it("accepts either alternative or the full pair", () => {
    expect(isVerbFormCorrect("was", "was/were")).toBe(true);
    expect(isVerbFormCorrect("were", "was/were")).toBe(true);
    expect(isVerbFormCorrect("was/were", "was/were")).toBe(true);
  });

  it("rejects the wrong form", () => {
    expect(isVerbFormCorrect("brought", "bought")).toBe(false);
  });
});

describe("isNearMiss", () => {
  it("accepts a typo as almost right", () => {
    expect(isNearMiss("interships", ["internship"])).toBe(true);
    expect(isNearMiss("fedd", ["fed"])).toBe(true);
  });

  it("does not call an unrelated or empty answer almost right", () => {
    expect(isNearMiss("x", ["internship"])).toBe(false);
    expect(isNearMiss("deterred", ["internship"])).toBe(false);
    expect(isNearMiss("  ", ["fed"])).toBe(false);
  });

  it("is false for a correct answer", () => {
    expect(isNearMiss("Fed.", ["fed"])).toBe(false);
  });
});
