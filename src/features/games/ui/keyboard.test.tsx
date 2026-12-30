// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { RoundData } from "../rounds";
import { GENERAL } from "../subjects/general";
import { EXAM, TERMS } from "../subjects/general.fixtures";
import { GameRunner } from "./game-runner";
import { optionIndex } from "./use-game-keys";

vi.mock("@/features/practice/actions", () => ({ recordAttempt: vi.fn(() => Promise.resolve()) }));
vi.mock("@/features/events/actions", () => ({ trackStudentEvent: vi.fn(() => Promise.resolve()) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

afterEach(cleanup);

const summary = { title: "Koniec", pickerHref: "/p", backHref: "/b", backLabel: "Wróć" };
const play = (round: RoundData) => render(<GameRunner subject={GENERAL} round={round} roundKey="r" ctx={{ token: "t", game: round.game }} exitHref="/x" summary={summary} />);
const press = (key: string, init: KeyboardEventInit = {}) => fireEvent.keyDown(document.body, { key, ...init });
const status = () => document.querySelector("main > [role=status]")?.textContent ?? "";
const [risk, product] = TERMS;

describe("optionIndex", () => {
  it("takes a number or the first letter of a label", () => {
    expect(optionIndex("2", ["A", "B"])).toBe(1);
    expect(optionIndex("b", ["T", "F", "BI"])).toBe(2);
    expect([optionIndex("3", ["A", "B"]), optionIndex("Enter", ["E"])]).toEqual([-1, -1]);
  });
});

describe("playing with the keyboard", () => {
  it("dictation: the caret waits in the answer, also for the next word", () => {
    play({ game: "dyktando", questions: [{ itemId: "1", answer: "risk", hint: "ryzyko" }, { itemId: "2", answer: "product", hint: "produkt" }] });
    const field = screen.getByLabelText("Co słyszysz?");
    expect(document.activeElement).toBe(field);
    fireEvent.click(screen.getByRole("button", { name: "Nie wiem" }));
    fireEvent.click(screen.getByRole("button", { name: "Dalej" }));
    expect(document.activeElement).toBe(field);
  });

  it("test questions: a letter answers, Enter moves on, and the answer joins the round's list", () => {
    play({ game: "prawda-falsz", questions: EXAM.slice(0, 2) });
    const history = screen.getByRole("region", { name: "Przebieg rundy" });
    press("b");
    expect(status()).toContain("Jeszcze nie.");
    expect(within(history).queryByRole("listitem")).toBeNull();
    press("Enter");
    expect(screen.getByText("Ryzyko zawsze jest zagrożeniem.")).toBeTruthy();
    expect(within(history).getByRole("listitem").textContent).toContain("A. Sponsor");
    press("f");
    expect(status()).toContain("Dobrze.");
  });

  it("leaves browser shortcuts and held keys alone", () => {
    play({ game: "prawda-falsz", questions: EXAM.slice(0, 2) });
    press("a", { metaKey: true });
    press("a", { repeat: true });
    expect(status()).toBe("");
  });

  it("spelling: letters are typed (Polish ones with Alt), Backspace takes one back, Enter checks", () => {
    play({ game: "pisownia", questions: [{ itemId: "x", answer: "Koś", hint: "?", letters: ["ś", "o", "k"] }] });
    const box = screen.getByLabelText("Ułożone litery");
    ["k", "x", "ś", "Backspace", "o"].forEach((key) => press(key));
    expect(box.querySelector(".sr-only")?.textContent).toBe("ko");
    press("ś", { altKey: true });
    press("Enter");
    expect(status()).toContain("Dobrze.");
  });

  it("matching: a number picks on the left, a letter on the right", () => {
    const side = (text: "front" | "back") => [risk, product].map((card) => ({ itemId: card.id, text: card[text] }));
    play({ game: "dopasowywanie", cards: TERMS, round: { left: side("front"), right: side("back").reverse() } });
    press("a");
    press("1");
    expect(screen.getByRole("button", { name: "Ryzyko" }).getAttribute("aria-pressed")).toBe("true");
    press("b");
    expect(screen.getByRole("button", { name: /Ryzyko/ }).hasAttribute("disabled")).toBe(true);
  });

  it("memory: arrows go on from a card that was just matched", () => {
    const deck = [risk, product].flatMap((card) => (["front", "back"] as const).map((side) => ({ cardId: `${card.id}-${side}`, itemId: card.id, text: card[side], side })));
    play({ game: "memory", cards: TERMS, deck });
    const flip = () => fireEvent.click(document.activeElement!);
    press("ArrowRight");
    flip();
    press("ArrowRight");
    flip();
    press("ArrowRight");
    const tiles = screen.getAllByRole("button");
    expect(document.activeElement).toBe(tiles[2]);
  });
});
