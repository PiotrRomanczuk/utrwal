// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ENGLISH, toCards, type EnglishItem } from "../subjects/english";
import { GapsGame } from "./gaps-game";
import { MatchGame } from "./match-game";
import { MemoryGame } from "./memory-game";
import { QuizGame } from "./quiz-game";
import type { GameProps } from "./shared";
import { SpellingGame } from "./spelling-game";
import { VerbsGame } from "./verbs-game";

vi.mock("@/features/practice/actions", () => ({ recordAttempt: vi.fn(() => Promise.resolve()) }));
vi.mock("@/features/events/actions", () => ({ trackStudentEvent: vi.fn(() => Promise.resolve()) }));

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const summary: GameProps["summary"] = { title: "Quiz", pickerHref: "/p", backHref: "/b", backLabel: "Wróć" };
const props = { subject: ENGLISH, ctx: { token: "t", game: "quiz" } as GameProps["ctx"], exitHref: "/x", summary };
const has = (element: Element | null, name: string) => element?.classList.contains(name) ?? false;
const button = (name: string | RegExp) => screen.getByRole("button", { name });

const question = (itemId: string, prompt: string, correct: string) => ({
  itemId, direction: "front-back" as const, prompt, note: null, options: [correct, "kupić", "ukraść", "zgubić"], correct, glossary: [],
});
const questions = [question("1", "borrow", "pożyczyć"), question("2", "return", "oddać")];

describe("verdict on an option", () => {
  it("shakes the wrong pick, pops the right one and leaves the rest still", () => {
    render(<QuizGame {...props} questions={questions} />);
    expect(has(button(/kupić/), "animate-shake")).toBe(false);
    fireEvent.click(button(/kupić/));
    expect(has(button(/kupić/), "animate-shake")).toBe(true);
    expect(has(button(/pożyczyć/), "animate-pop")).toBe(true);
    expect(button(/zgubić/).className).not.toMatch(/animate-/);
  });

  it("mounts the next prompt afresh, so it enters again", () => {
    render(<QuizGame {...props} questions={questions} />);
    const first = screen.getByText("borrow").closest(".animate-enter");
    fireEvent.click(button(/pożyczyć/));
    expect(first?.isConnected).toBe(true);
    fireEvent.click(button("Dalej"));
    const second = screen.getByText("return").closest(".animate-enter");
    expect(second).not.toBeNull();
    expect(first?.isConnected).toBe(false);
  });
});

describe("typed fields", () => {
  const gap = (id: string) => ({ id, type: "gap" as const, prompt: `${id} ___ tea.`, answers: ["drinks"], explanation: "", context: null });

  it("keeps the same input between questions, so the phone keyboard stays open", () => {
    render(<GapsGame {...props} questions={[gap("Ann"), gap("Tom")]} />);
    const input = screen.getByLabelText(/Twoja odpowiedź/);
    fireEvent.change(input, { target: { value: "eats" } });
    fireEvent.click(button("Sprawdź"));
    expect(has(input, "animate-shake")).toBe(true);
    fireEvent.click(button("Dalej"));
    expect(screen.getByText("Tom ___ tea.")).toBeTruthy();
    expect(screen.getByLabelText(/Twoja odpowiedź/)).toBe(input);
    expect(input.className).not.toMatch(/animate-(shake|pop)/);
  });

  it("does not shake after \"Nie wiem\"", () => {
    render(<GapsGame {...props} questions={[gap("Ann")]} />);
    fireEvent.click(button("Nie wiem"));
    expect(has(screen.getByLabelText(/Twoja odpowiedź/), "animate-shake")).toBe(false);
  });

  it("shows which verb form was wrong", () => {
    render(<VerbsGame {...props} questions={[{ itemId: "v", base: "go", pl: "iść", past: "went", pastParticiple: "gone" }]} />);
    fireEvent.change(screen.getByLabelText(/^II forma/), { target: { value: "went" } });
    fireEvent.change(screen.getByLabelText(/III forma/), { target: { value: "went" } });
    fireEvent.click(button("Sprawdź"));
    expect(has(screen.getByLabelText(/^II forma/), "animate-pop")).toBe(true);
    expect(has(screen.getByLabelText(/III forma/), "animate-shake")).toBe(true);
  });
});

const item = (id: string, en: string, pl: string): EnglishItem => ({ id, kind: "word", en, pl, example: null, ipa: null, past: null, pastParticiple: null });
const cards = toCards([item("a", "dog", "pies"), item("b", "cat", "kot")]);

describe("pairs", () => {
  it("matching: the new pair is green until the next pick, then fades", () => {
    const pairs = { left: cards.map(({ id, front }) => ({ itemId: id, text: front })), right: cards.map(({ id, back }) => ({ itemId: id, text: back })) };
    render(<MatchGame {...props} round={pairs} cards={cards} />);
    fireEvent.click(button("dog"));
    fireEvent.click(button("pies"));
    expect([button(/dog/), button(/pies/)].every((tile) => has(tile, "animate-pop"))).toBe(true);
    fireEvent.click(button("cat"));
    expect([button("dog"), button("pies")].every((tile) => has(tile, "opacity-70"))).toBe(true);
  });

  it("memory: turns cards over and shakes a pair that does not match, without blocking the next tap", () => {
    vi.useFakeTimers();
    const deck = cards.flatMap(({ id, front, back }) => [{ cardId: `${id}-front`, itemId: id, text: front, side: "front" as const }, { cardId: `${id}-back`, itemId: id, text: back, side: "back" as const }]);
    render(<MemoryGame {...props} deck={deck} cards={cards} />);
    const tiles = screen.getAllByRole("button", { name: "Zakryta karta" });
    fireEvent.click(tiles[0]);
    expect(has(tiles[0].firstElementChild, "rotate-y-180")).toBe(true);
    // The answer on a closed card is hidden, not just turned away.
    const faces = (tile: HTMLElement) => [...tile.firstElementChild!.children].map((face) => has(face, "invisible"));
    expect([faces(tiles[0]), faces(tiles[1])]).toEqual([[true, false], [false, true]]);
    fireEvent.click(tiles[2]);
    expect(has(tiles[0], "animate-shake") && has(tiles[2], "animate-shake")).toBe(true);
    fireEvent.click(tiles[1]);
    expect(tiles[1].getAttribute("aria-label")).toBe("pies");
    expect(tiles[0].getAttribute("aria-label")).toBe("Zakryta karta");
  });
});

describe("spelling", () => {
  it("lands only the new letter and reads the word whole", () => {
    render(<SpellingGame {...props} questions={[{ itemId: "1", answer: "cat", hint: "kot", letters: ["c", "a", "t"] }]} />);
    const box = screen.getByLabelText("Ułożone litery");
    fireEvent.click(button("c"));
    const first = box.querySelector(".animate-land");
    fireEvent.click(button("a"));
    expect(box.querySelectorAll(".animate-land")).toHaveLength(2);
    expect(box.querySelector(".animate-land")).toBe(first);
    expect(box.querySelector(".sr-only")?.textContent).toBe("ca");
  });
});
