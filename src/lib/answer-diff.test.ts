import { describe, expect, it } from "vitest";
import { closestAnswer, countWordChanges, describeMistake, diffAnswer, preferredAnswer } from "./answer-diff";

describe("diffAnswer", () => {
  it("marks unrelated words whole instead of the letters they share by accident", () => {
    expect(diffAnswer("wrong", "journey").segments).toEqual([{ text: "wrong", status: "removed" }, { text: "journey", status: "added" }]);
  });

  it("marks a missing letter inside one word", () => {
    expect(diffAnswer("couragous", "courageous")).toEqual({
      unit: "char",
      segments: [
        { status: "same", text: "courag" },
        { status: "added", text: "e" },
        { status: "same", text: "ous" },
      ],
    });
  });

  it("marks an extra letter and ignores letter case", () => {
    expect(diffAnswer("Kipt", "kept").segments).toEqual([
      { status: "same", text: "k" },
      { status: "removed", text: "i" },
      { status: "added", text: "e" },
      { status: "same", text: "pt" },
    ]);
  });

  it("compares sentences word by word, ignoring final punctuation", () => {
    expect(diffAnswer("I killed two birds by the one stone", "I killed two birds with one stone.")).toEqual({
      unit: "word",
      segments: [
        { status: "same", text: "I killed two birds" },
        { status: "removed", text: "by the" },
        { status: "added", text: "with" },
        { status: "same", text: "one stone." },
      ],
    });
  });

  it("compares a two-word answer word by word", () => {
    expect(diffAnswer("usede to", "used to").segments).toEqual([
      { status: "removed", text: "usede" },
      { status: "added", text: "used" },
      { status: "same", text: "to" },
    ]);
  });
});

describe("describeMistake", () => {
  it.each([
    ["couragous", "courageous", "Brakuje litery e."],
    ["deterd", "deterred", "Podwójne r: krótka akcentowana sylaba na końcu, więc przed -ed podwajamy spółgłoskę."],
    ["stoped", "stopped", "Podwójne p: krótka akcentowana sylaba na końcu, więc przed -ed podwajamy spółgłoskę."],
    ["earht", "earth", "Zamienione litery: ht zamiast th."],
    ["kipt", "kept", "Zła litera: i zamiast e."],
    ["adress", "address", "Podwójne d: w tym słowie piszemy dd."],
    ["untill", "until", "Pojedyncze l: w tym słowie piszemy jedno l."],
    ["usede", "used", "Jedna litera za dużo (e)."],
  ])("explains %s → %s", (given, correct, sentence) => {
    expect(describeMistake(given, correct)).toBe(sentence);
  });

  it("points at the word with a typo inside a phrase", () => {
    expect(describeMistake("usede to", "used to")).toBe("W słowie „used”: jedna litera za dużo (e).");
  });

  it("names a wrong word in a sentence", () => {
    expect(describeMistake("I killed two birds by the one stone", "I killed two birds with one stone")).toBe(
      "Zamiast „by the” powinno być „with”.",
    );
    expect(describeMistake("She bring a lot of food", "She brought a lot of food")).toBe("Zamiast „bring” powinno być „brought”.");
  });

  it("names an extra or missing word", () => {
    expect(describeMistake("I killed two birds with the one stone", "I killed two birds with one stone.")).toBe(
      "Niepotrzebne słowo „the”.",
    );
    expect(describeMistake("I killed two birds one stone", "I killed two birds with one stone.")).toBe("Brakuje słowa „with”.");
  });

  it("stays silent when there is nothing simple to say", () => {
    expect(describeMistake("brang", "brought")).toBeNull();
    expect(describeMistake("", "brought")).toBeNull();
    expect(describeMistake("Used to.", "used to")).toBeNull();
  });
});

describe("countWordChanges", () => {
  it("counts the words to change between the prompt and the answer", () => {
    expect(countWordChanges("I killed two birds by one stone.", "I killed two birds with one stone.")).toBe(1);
    expect(countWordChanges("He go to school yesterday", "He went to school yesterday")).toBe(1);
    expect(countWordChanges("She have went home", "She has gone home")).toBe(2);
  });
});

describe("closestAnswer", () => {
  it("picks the accepted variant nearest to what was typed", () => {
    expect(closestAnswer("she use to", ["used to", "she used to"])).toBe("she used to");
  });
});

describe("preferredAnswer", () => {
  const answers = ["Although Wordle is popular, she is proud.", "Though Wordle is popular, she is proud."];
  it("shows the canonical answer for a wrong answer", () => {
    expect(preferredAnswer("Despite Wordle is popular, she is proud.", answers)).toBe(answers[0]);
  });
  it("follows a typo of a specific alternative", () => {
    expect(preferredAnswer("Thogh Wordle is popular, she is proud.", answers)).toBe(answers[1]);
  });
});

describe("describeMistake for rewritten sentences", () => {
  it("skips the replacement line when the whole sentence differs", () => {
    expect(describeMistake("would wait", "Though Wordle is popular, she is proud it was created for her.")).toBeNull();
  });
});
