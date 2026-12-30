// @vitest-environment happy-dom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { TransformationQuestion } from "../logic/transformations";
import { ENGLISH } from "../subjects/english";
import { TransformationsGame } from "./transformations-game";

const answer = vi.fn();
vi.mock("./use-round", () => ({
  useRound: () => ({ index: 0, isFinished: false, segments: ["current"], results: [], answer, next: vi.fn() }),
}));
vi.mock("@/features/events/tracking", () => ({ useTrack: () => vi.fn() }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const question: TransformationQuestion = {
  exerciseId: "e1",
  source: "I have never been to Spain.",
  keyword: "NEVER",
  target: "I ___ Spain.",
  answers: ["have never been to"],
  explanation: "",
};
const summary = { title: "t", pickerHref: "/", backHref: "/", backLabel: "Wróć" };

let container: HTMLDivElement;
let root: Root;

function render(hasDyslexia: boolean) {
  act(() => root.render(<TransformationsGame subject={ENGLISH} questions={[question]} ctx={{ token: "t", game: "transformacje" }} exitHref="/" summary={summary} hasDyslexia={hasDyslexia} />));
}

function submit(text: string) {
  const input = container.querySelector("input")!;
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, text);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  act(() => container.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
}

beforeEach(() => {
  answer.mockClear();
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe("TransformationsGame spelling tolerance", () => {
  it("counts \"nveer been to\" as correct, shown as Prawie., when spelling is tolerated (as in the matura)", () => {
    render(true);
    submit("have nveer been to");
    expect(answer).toHaveBeenCalledWith(expect.objectContaining({ isCorrect: true, promptLang: "en", answerLang: "en" }));
    const feedback = container.querySelector("[role=status]")!;
    expect(feedback.querySelector("strong")?.textContent).toBe("Prawie.");
    expect(feedback.textContent).toContain("literówka nie liczy się jako błąd");
    expect(feedback.querySelectorAll("dd[lang=en]").length).toBe(2);
  });

  it("without tolerance the same typo is still a mistake", () => {
    render(false);
    submit("have nveer been to");
    expect(answer).toHaveBeenCalledWith(expect.objectContaining({ isCorrect: false }));
    expect(container.querySelector("[role=status] strong")?.textContent).toBe("Prawie.");
    expect(container.querySelector("[role=status]")?.textContent).not.toContain("Zaliczone");
  });

  it("marks the English text as English", () => {
    render(false);
    expect(container.querySelector("p[lang=en]")?.textContent).toBe(question.source);
    expect(container.querySelector("strong[lang=en]")?.textContent).toBe("NEVER");
    submit("have never been to");
    expect(container.querySelector("[role=status] strong")?.textContent).toBe("Dobrze.");
  });
});
