import { describe, expect, it } from "vitest";
import { cellKey, heatmap, topErrors } from "./diagnosis";

const base = { unitId: "G2", format: "transform", nationalPct: 31, number: "9.2", sheet: "2026-05" };
const rejected = [{ answer: "rather you to send", reason: "Po would rather z inną osobą stoi czas przeszły." }];

describe("heatmap", () => {
  it("shows the score with and without the dyslexia rule next to the national average", () => {
    const cells = heatmap([
      { ...base, verdict: "ok", answer: "rather you sent", rejected },
      { ...base, verdict: "spelling", answer: "rahter you sent", rejected },
      { ...base, verdict: "bad", answer: "rather you to send", rejected },
      { ...base, verdict: "bad", answer: "rather you to send", rejected },
    ]);
    expect(cells.get(cellKey("G2", "transform"))).toEqual({ own: 50, ownStandard: 25, national: 31, attempts: 4 });
  });
});

describe("topErrors", () => {
  it("groups wrong answers by the CKE reason and skips passing ones", () => {
    const errors = topErrors([
      { ...base, verdict: "bad", answer: "Rather you to send", rejected },
      { ...base, verdict: "bad", answer: "rather you to send", rejected },
      { ...base, verdict: "spelling", answer: "rahter you sent", rejected },
      { ...base, verdict: "over", answer: "would rather you sent it to me", rejected },
    ]);
    expect(errors[0]).toMatchObject({ count: 2, reason: rejected[0].reason });
    expect(errors[1]).toMatchObject({ count: 1, reason: "Przekroczony limit wyrazów" });
    expect(errors).toHaveLength(2);
  });
});
