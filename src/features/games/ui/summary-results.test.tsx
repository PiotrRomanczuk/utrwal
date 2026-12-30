// @vitest-environment happy-dom
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { RoundResult } from "../types";
import { ReviewList } from "./summary-results";

// A quiz result has the same shape in both directions: the English word is the label, the Polish one the solution.
// The picked option is in the answer language of the question's direction (`givenLang`).
const quizResult = (key: string, label: string, solution: string, given: string, givenLang: "en" | "pl"): RoundResult => ({
  key, label, solution, given, isCorrect: false, promptLang: "en", answerLang: "pl", givenLang,
});
const sentenceResult: RoundResult = { key: "s", label: "He is tall.", solution: "He is tall", given: "He tall", isCorrect: false, promptLang: "en", answerLang: "en" };
const dictationResult: RoundResult = { key: "d", label: "borrow", solution: "pożyczyć", given: "borow", isCorrect: false, promptLang: "en", answerLang: "pl", givenLang: "en" };

function langOf(container: HTMLElement, text: string) {
  return [...container.querySelectorAll("[lang]")].find((el) => el.textContent === text)?.getAttribute("lang");
}

describe("ReviewList language marks", () => {
  it("en→pl quiz: the English word is lang=en, the Polish solution and the Polish pick are lang=pl", () => {
    const result = quizResult("1", "borrow", "pożyczyć", "kupić", "pl");
    const { container } = render(<ReviewList results={[result]} />);
    expect(langOf(container, "borrow")).toBe("en");
    expect(langOf(container, "pożyczyć")).toBe("pl");
    expect(langOf(container, "kupić")).toBe("pl");
    expect(container.querySelectorAll("[lang=en]")).toHaveLength(1);
  });

  it("pl→en quiz: the picked English option is lang=en", () => {
    const result = quizResult("2", "lend", "pożyczać", "buy", "en");
    const { container } = render(<ReviewList results={[result]} />);
    expect(langOf(container, "lend")).toBe("en");
    expect(langOf(container, "pożyczać")).toBe("pl");
    expect(langOf(container, "buy")).toBe("en");
  });

  it("dictation: the English text the student typed is lang=en although the solution is Polish", () => {
    const { container } = render(<ReviewList results={[dictationResult]} />);
    expect(langOf(container, "pożyczyć")).toBe("pl");
    expect(langOf(container, "borow")).toBe("en");
  });

  it("an English solution and answer are lang=en", () => {
    const { container } = render(<ReviewList results={[sentenceResult]} />);
    expect(langOf(container, "He is tall")).toBe("en");
    expect(langOf(container, "He tall")).toBe("en");
  });
});
