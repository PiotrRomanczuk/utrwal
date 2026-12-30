import { describe, expect, it } from "vitest";
import { checkAnswer, countWords, isSpellingOnly, osaDistance, type CheckableItem } from "./check";

const rather: CheckableItem = {
  accepted: ["rather you sent", "rather that you sent", "rather you send", "rather you did send"],
  rejected: [
    { answer: "rather you to send", reason: "Po would rather z inną osobą stoi czas przeszły, nie bezokolicznik." },
    { answer: "rahter you sent", reason: "Pisownia: rather." },
  ],
  rule: "would rather + inna osoba + czas przeszły",
  wordLimit: 5,
};
const must: CheckableItem = {
  accepted: ["must have left"],
  rejected: [{ answer: "must have forgotten", reason: "Polonizm: forget sth on the table." }],
  rule: "must have + III forma",
  wordLimit: 5,
};
const strength: CheckableItem = { accepted: ["strength", "strengths"], rejected: [{ answer: "strongly", reason: "Po extra potrzebny rzeczownik." }], rule: "", wordLimit: null };

describe("countWords", () => {
  it("counts contractions and hyphenated words as one", () => {
    expect(countWords("wasn't in working order")).toBe(4);
    expect(countWords("  well-built  house ")).toBe(2);
    expect(countWords("")).toBe(0);
  });
});

describe("osaDistance", () => {
  it("treats a swap of neighbouring letters as one edit", () => {
    expect(osaDistance("lfet", "left")).toBe(1);
    expect(osaDistance("strenght", "strength")).toBe(1);
  });
});

describe("checkAnswer", () => {
  it("accepts every answer CKE accepted, with contractions expanded", () => {
    expect(checkAnswer(rather, "Rather you sent", false).verdict).toBe("ok");
    expect(checkAnswer(must, "must've left", false).verdict).toBe("ok");
  });

  it("explains a rejected answer with the CKE reason", () => {
    const result = checkAnswer(rather, "rather you to send", false);
    expect(result).toMatchObject({ verdict: "bad", expected: "rather you sent" });
    expect(result.reason).toContain("czas przeszły");
    expect(checkAnswer(must, "must have forgotten", true).reason).toContain("Polonizm");
  });

  it("keeps the item's full rule next to the reason for this particular answer", () => {
    expect(checkAnswer(rather, "rather you to send", false).rule).toBe(rather.rule);
    expect(checkAnswer(must, "must have left it there yesterday", false).rule).toBe(must.rule);
    expect(checkAnswer(must, "", false).rule).toBe(must.rule);
  });

  it("marks answers over the word limit before anything else", () => {
    expect(checkAnswer(must, "must have left it there yesterday", false).verdict).toBe("over");
  });

  it("forgives spelling for a dyslexic student, but not for others", () => {
    expect(checkAnswer(rather, "rahter you sent", true).verdict).toBe("spelling");
    expect(checkAnswer(rather, "rahter you sent", false)).toMatchObject({ verdict: "bad", reason: "Pisownia: rather." });
    expect(checkAnswer(strength, "strenght", true).verdict).toBe("spelling");
    expect(checkAnswer(must, "must hav left", true).verdict).toBe("spelling");
  });

  it("never forgives grammar as spelling", () => {
    expect(checkAnswer(must, "must had left", true).verdict).toBe("bad");
    expect(checkAnswer(strength, "strongly", true).verdict).toBe("bad");
    expect(checkAnswer(must, "must have leave", true).verdict).toBe("bad");
  });

  it("rejects an empty answer", () => {
    expect(checkAnswer(must, "   ", true)).toMatchObject({ verdict: "bad", reason: "Brak odpowiedzi." });
  });
});

describe("isSpellingOnly", () => {
  it("requires the same number of words", () => {
    expect(isSpellingOnly("was served", "was being served")).toBe(false);
  });
});
