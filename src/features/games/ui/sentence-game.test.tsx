// @vitest-environment happy-dom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SentenceQuestion } from "../logic/sentence";
import { ENGLISH } from "../subjects/english";
import { SentenceGame } from "./sentence-game";

vi.mock("./use-round", () => ({
  useRound: () => ({ index: 0, isFinished: false, segments: ["current"], results: [], answer: vi.fn(), next: vi.fn() }),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const question: SentenceQuestion = {
  exerciseId: "e1",
  answer: "I have a small dog",
  alternatives: [],
  words: ["small", "a", "dog", "have", "I"],
  explanation: "",
};
const summary = { title: "t", pickerHref: "/", backHref: "/", backLabel: "Wróć" };

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  act(() => root.render(<SentenceGame subject={ENGLISH} questions={[question]} ctx={{ token: "t", game: "ukladanka" }} exitHref="/" summary={summary} />));
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

const tiles = () => [...container.querySelectorAll<HTMLButtonElement>("[data-testid=sentence-tiles] button")];
const tile = (word: string) => tiles().find((button) => button.textContent === word)!;
const press = (button: HTMLButtonElement) => {
  button.focus();
  act(() => button.click());
};

describe("SentenceGame keyboard use", () => {
  it("moves focus to the next free tile after a tile is chosen, not to <body>", () => {
    press(tile("small"));
    expect(document.activeElement).toBe(tile("a"));
    press(tile("have"));
    expect(document.activeElement).toBe(tile("I"));
  });

  it("wraps round to a free tile that comes earlier", () => {
    press(tile("small"));
    press(tile("I"));
    expect(document.activeElement).toBe(tile("a"));
  });

  it("moves focus to \"Sprawdź\" when no tile is left", () => {
    ["small", "a", "dog", "have", "I"].forEach((word) => press(tile(word)));
    const check = [...container.querySelectorAll("button")].find((button) => button.textContent === "Sprawdź");
    expect(check?.disabled).toBe(false);
    expect(document.activeElement).toBe(check);
  });

  it("gives focus back to the tile that \"Cofnij słowo\" frees", () => {
    press(tile("dog"));
    press([...container.querySelectorAll("button")].find((button) => button.textContent === "Cofnij słowo")!);
    expect(document.activeElement).toBe(tile("dog"));
  });
});

describe("SentenceGame markup", () => {
  it("makes a one-letter tile at least 48 px wide (touch target ≥ 44 px)", () => {
    expect(tile("a").classList.contains("min-w-12")).toBe(true);
    expect(tiles().every((button) => button.classList.contains("min-w-12") && button.classList.contains("min-h-12"))).toBe(true);
  });

  it("marks the English text as English and labels the sentence in the content, not with aria-label", () => {
    press(tile("small"));
    const sentence = container.querySelector(".sr-only")?.parentElement;
    expect(sentence?.getAttribute("aria-label")).toBeNull();
    expect(sentence?.querySelector(".sr-only")?.textContent).toBe("Ułożone zdanie:");
    expect(sentence?.querySelector("[lang=en]")?.textContent).toBe("small");
    expect(container.querySelector("[data-testid=sentence-tiles]")?.getAttribute("lang")).toBe("en");
  });

  it("marks the solution as English after an answer", () => {
    ["small", "a", "dog", "have", "I"].forEach((word) => press(tile(word)));
    act(() => [...container.querySelectorAll("button")].find((button) => button.textContent === "Sprawdź")!.click());
    const feedback = container.querySelector("[role=status]");
    const compared = [...(feedback?.querySelectorAll("dd[lang=en]") ?? [])];
    expect(compared.map((line) => line.textContent)).toEqual(["small a dog have I", "I have a small dog"]);
    expect(feedback?.textContent?.match(/I have a small dog/g)).toHaveLength(1);
  });
});
