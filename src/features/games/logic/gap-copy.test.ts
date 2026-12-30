import { describe, expect, it } from "vitest";
import { gapCopy } from "./gap-copy";

describe("gapCopy", () => {
  it("keeps the single-word wording", () => {
    expect(gapCopy(["went"])).toEqual({ heading: "Wpisz brakujące słowo", help: "Wpisz tylko brakujące słowo, bez reszty zdania." });
  });
  it("announces the word count for a phrase", () => {
    expect(gapCopy(["had studied"])).toEqual({ heading: "Wpisz brakujące słowa", help: "Wpisz brakujące słowa (2), bez reszty zdania." });
    expect(gapCopy(["would be studying"]).help).toContain("(3)");
  });
  it("goes neutral when alternatives differ in length", () => {
    expect(gapCopy(["had studied", "studied"]).heading).toBe("Wpisz brakujący fragment");
  });
});
