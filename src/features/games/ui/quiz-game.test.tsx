// @vitest-environment happy-dom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { QuizQuestion } from "../logic/quiz";
import { ENGLISH } from "../subjects/english";
import { QuizGame } from "./quiz-game";

vi.mock("./use-round", () => ({
  useRound: () => ({ index: 0, isFinished: false, segments: ["current"], results: [], answer: vi.fn(), next: vi.fn() }),
}));
vi.mock("@/features/events/tracking", () => ({ useTrack: () => vi.fn() }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const enPl: QuizQuestion = {
  itemId: "i1",
  direction: "front-back",
  prompt: "borrow",
  note: null,
  options: ["pożyczyć", "kupić"],
  correct: "pożyczyć",
  glossary: [{ option: "kupić", meaning: "buy" }],
};
const plEn: QuizQuestion = {
  itemId: "i1",
  direction: "back-front",
  prompt: "pożyczyć",
  note: null,
  options: ["borrow", "buy"],
  correct: "borrow",
  glossary: [{ option: "buy", meaning: "kupić" }],
};
const summary = { title: "t", pickerHref: "/", backHref: "/", backLabel: "Wróć" };

let container: HTMLDivElement;
let root: Root;

const texts = (selector: string) => [...container.querySelectorAll(selector)].map((node) => node.textContent);

function render(question: QuizQuestion) {
  act(() => root.render(<QuizGame subject={ENGLISH} questions={[question]} ctx={{ token: "t", game: "quiz" }} exitHref="/" summary={summary} />));
}

beforeEach(() => {
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe("QuizGame language marks", () => {
  it("en-pl: the prompt is English, the options are Polish, the result names the English word", () => {
    render(enPl);
    expect(texts("main [lang=en]")).toEqual(["borrow"]);
    expect(texts("button [lang=pl]")).toEqual(["pożyczyć", "kupić"]);
    act(() => container.querySelectorAll<HTMLButtonElement>("button:has([lang=pl])")[1].click());
    expect(texts("[role=status] span[lang=en]")).toEqual(["borrow"]);
    expect(texts("section[aria-label] [lang=pl]")).toEqual(["kupić"]);
    expect(texts("section[aria-label] [lang=en]")).toEqual(["buy"]);
  });

  it("pl-en: the prompt is Polish, the options are English", () => {
    render(plEn);
    expect(texts("main [lang=pl]")).toEqual(["pożyczyć"]);
    expect(texts("button [lang=en]")).toEqual(["borrow", "buy"]);
    act(() => container.querySelectorAll<HTMLButtonElement>("button:has([lang=en])")[0].click());
    expect(texts("[role=status] span[lang=en]")).toEqual(["borrow"]);
    expect(texts("section[aria-label] [lang=en]")).toEqual(["buy"]);
    expect(texts("section[aria-label] [lang=pl]")).toEqual(["kupić"]);
  });
});
