// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ENGLISH, toCards, type EnglishItem } from "../subjects/english";
import type { GameProps } from "./shared";
import { AnswerDiffView } from "./answer-diff-view";
import { DictationGame } from "./dictation-game";
import { GapsGame } from "./gaps-game";
import { MatchGame } from "./match-game";
import { QuizGame } from "./quiz-game";
import { ReadingText } from "./reading-text";
import { GoodList, ReviewList } from "./summary-results";
import { TrueFalseGame } from "./true-false-game";
import { VerbsGame } from "./verbs-game";

vi.mock("@/features/practice/actions", () => ({ recordAttempt: vi.fn(() => Promise.resolve()) }));
vi.mock("@/features/events/actions", () => ({ trackStudentEvent: vi.fn(() => Promise.resolve()) }));

afterEach(cleanup);

const summary: GameProps["summary"] = { title: "Koniec", pickerHref: "/p", backHref: "/b", backLabel: "Wróć" };
const props = { subject: ENGLISH, ctx: { token: "t", game: "quiz" } as GameProps["ctx"], exitHref: "/x", summary };

const quizQuestion = (direction: "front-back" | "back-front") => ({
  itemId: "1",
  direction,
  prompt: direction === "front-back" ? "borrow" : "pożyczyć",
  note: null,
  options: direction === "front-back" ? ["pożyczyć", "kupić", "oddać", "ukraść"] : ["borrow", "buy", "return", "steal"],
  correct: direction === "front-back" ? "pożyczyć" : "borrow",
  glossary: [],
});

describe("quiz", () => {
  it("reads the English prompt in English and the Polish options in Polish", () => {
    render(<QuizGame {...props} questions={[quizQuestion("front-back")]} />);
    expect(screen.getByText("borrow").closest("[lang]")?.getAttribute("lang")).toBe("en");
    expect(screen.getByText("kupić").closest("[lang]")?.getAttribute("lang")).toBe("pl");
  });

  it("reads English options in English when the prompt is Polish", () => {
    render(<QuizGame {...props} questions={[quizQuestion("back-front")]} />);
    expect(screen.getByText("buy").closest("[lang]")?.getAttribute("lang")).toBe("en");
  });

  it("announces a wrong answer in the live region and describes Dalej by it", () => {
    render(<QuizGame {...props} questions={[quizQuestion("front-back")]} />);
    const region = screen.getByRole("status");
    expect(region.textContent).toBe("");
    fireEvent.click(screen.getByText("kupić"));
    expect(screen.getByRole("status")).toBe(region);
    expect(region.textContent).toContain("Jeszcze nie.");
    expect(within(region).getByText("borrow").getAttribute("lang")).toBe("en");
    const next = within(region).getByRole("button", { name: "Dalej" });
    expect(next.getAttribute("aria-describedby")).toBeTruthy();
  });

  it("announces a right answer", () => {
    render(<QuizGame {...props} questions={[quizQuestion("front-back")]} />);
    fireEvent.click(screen.getByText("pożyczyć", { selector: "span" }));
    expect(screen.getByRole("status").textContent).toContain("Dobrze.");
  });
});

const words: EnglishItem[] = [
  { id: "a", kind: "word", en: "borrow", pl: "pożyczyć", example: null, ipa: null, past: null, pastParticiple: null },
  { id: "b", kind: "word", en: "lend", pl: "pożyczać komuś", example: null, ipa: null, past: null, pastParticiple: null },
];
const cards = toCards(words);
const pairs = {
  left: [{ itemId: "a", text: "borrow" }, { itemId: "b", text: "lend" }],
  right: [{ itemId: "a", text: "pożyczyć" }, { itemId: "b", text: "pożyczać komuś" }],
};

describe("matching", () => {
  const announcement = () => document.querySelector("[aria-live=polite].sr-only")?.textContent;

  it("says which word is picked: aria-pressed and a spoken message", () => {
    render(<MatchGame {...props} round={pairs} cards={cards} />);
    const word = screen.getByRole("button", { name: "borrow" });
    expect(word.getAttribute("aria-pressed")).toBe("false");
    expect(announcement()).toBe("");
    fireEvent.click(word);
    expect(word.getAttribute("aria-pressed")).toBe("true");
    expect(announcement()).toBe("Wybrano: borrow. Teraz wybierz znaczenie.");
    expect(document.querySelector("[aria-live=polite].sr-only [lang=en]")?.textContent).toBe("borrow");
  });

  it("does not put aria-pressed on the Polish column", () => {
    render(<MatchGame {...props} round={pairs} cards={cards} />);
    expect(screen.getByRole("button", { name: "pożyczyć" }).hasAttribute("aria-pressed")).toBe(false);
  });

  it("announces a miss and then the pair", () => {
    render(<MatchGame {...props} round={pairs} cards={cards} />);
    fireEvent.click(screen.getByRole("button", { name: "borrow" }));
    fireEvent.click(screen.getByRole("button", { name: /pożyczać komuś/ }));
    expect(announcement()).toContain("Nie ta para.");
    fireEvent.click(screen.getByRole("button", { name: /^pożyczyć/ }));
    expect(announcement()).toBe("Dobrze: borrow to pożyczyć.");
  });
});

describe("typed answers", () => {
  const field = (element: HTMLElement) => ({ lang: element.getAttribute("lang"), autoCorrect: element.getAttribute("autocorrect") });

  it("gaps: the field is English and not auto-corrected", () => {
    const exercise = { id: "e", type: "gap" as const, prompt: "She ___ tea.", answers: ["drinks"], explanation: "", context: null };
    render(<GapsGame {...props} questions={[exercise]} />);
    expect(field(screen.getByLabelText(/Twoja odpowiedź/))).toEqual({ lang: "en", autoCorrect: "off" });
    expect(screen.getByText("She ___ tea.").getAttribute("lang")).toBe("en");
  });

  it("verbs: both fields are English and not auto-corrected", () => {
    const question = { itemId: "v", base: "go", pl: "iść", past: "went", pastParticiple: "gone" };
    render(<VerbsGame {...props} questions={[question]} />);
    expect(field(screen.getByLabelText(/^II forma/))).toEqual({ lang: "en", autoCorrect: "off" });
    expect(field(screen.getByLabelText(/III forma/))).toEqual({ lang: "en", autoCorrect: "off" });
  });

  it("dictation: the field is English and not auto-corrected", () => {
    render(<DictationGame {...props} questions={[{ itemId: "d", answer: "borrow", hint: "pożyczyć" }]} />);
    expect(field(screen.getByLabelText("Co słyszysz?"))).toEqual({ lang: "en", autoCorrect: "off" });
  });
});

describe("English text in feedback, summary and reading", () => {
  const langOf = (text: string) => screen.getByText(text).closest("[lang]")?.getAttribute("lang");

  it("the typed answer and the correct one are compared in English", () => {
    render(<AnswerDiffView given="I have went" correct="I have gone" lang="en" />);
    expect(screen.getByText("Wpisane").nextElementSibling?.getAttribute("lang")).toBe("en");
    expect(screen.getByText("Poprawnie").nextElementSibling?.getAttribute("lang")).toBe("en");
  });

  it("the round summary reads the English label in English", () => {
    const result = { key: "1", label: "borrow", solution: "pożyczyć", isCorrect: false, given: "kupić", promptLang: "en", answerLang: "pl" } as const;
    render(
      <>
        <ReviewList results={[result]} />
        <GoodList results={[{ ...result, key: "2", label: "lend", isCorrect: true }]} />
      </>,
    );
    expect(langOf("borrow")).toBe("en");
    expect(langOf("lend")).toBe("en");
    expect(screen.getByText("pożyczyć").closest("[lang]")?.getAttribute("lang")).toBe("pl");
  });

  it("the reading passage is English", () => {
    vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
    render(<ReadingText lang="en" text="Tom lives in Leeds." />);
    expect(langOf("Tom lives in Leeds.")).toBe("en");
    vi.unstubAllGlobals();
  });

  it("the true/false statement is English, the answer buttons Polish", () => {
    vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
    const exercise = { id: "e", type: "tfni" as const, prompt: "Tom lives in Leeds.", answers: ["T"], explanation: "", context: null };
    render(<TrueFalseGame {...props} questions={[exercise]} />);
    expect(langOf("Tom lives in Leeds.")).toBe("en");
    expect(screen.getByText("Prawda").closest("[lang]")?.getAttribute("lang")).toBe("pl");
    vi.unstubAllGlobals();
  });
});
