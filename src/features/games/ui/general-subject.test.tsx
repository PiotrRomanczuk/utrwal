// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createRng } from "@/lib/shuffle";
import type { GameSlug } from "../catalog";
import { buildCardRound, buildQuestionRound, type RoundData } from "../rounds";
import { GENERAL } from "../subjects/general";
import { EXAM, ORDERING, SORTING, TERMS } from "../subjects/general.fixtures";
import { GameRunner } from "./game-runner";

vi.mock("@/features/practice/actions", () => ({ recordAttempt: vi.fn(() => Promise.resolve()) }));
vi.mock("@/features/events/actions", () => ({ trackStudentEvent: vi.fn(() => Promise.resolve()) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/lib/speech", () => ({ isSpeechSupported: () => true, speak: vi.fn() }));

beforeEach(() => vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} }));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const summary = { title: "Koniec", pickerHref: "/p", backHref: "/b", backLabel: "Wróć" };
const play = (round: RoundData) => render(<GameRunner subject={GENERAL} round={round} roundKey="r" ctx={{ token: "t", game: round.game }} exitHref="/x" summary={summary} />);
const options = { size: 10, rng: createRng(1) };

const rounds: Array<[GameSlug, RoundData]> = [
  ["fiszki", buildCardRound("fiszki", TERMS, options)],
  ["quiz", buildCardRound("quiz", TERMS, options)],
  ["dopasowywanie", buildCardRound("dopasowywanie", TERMS, options)],
  ["memory", buildCardRound("memory", TERMS, options)],
  ["pisownia", buildCardRound("pisownia", TERMS, options)],
  ["luki", buildQuestionRound("luki", EXAM.filter((question) => question.type === "gap"), options)],
  ["prawda-falsz", buildQuestionRound("prawda-falsz", EXAM.filter((question) => question.type !== "gap"), options)],
  ["sortowanie", buildQuestionRound("sortowanie", SORTING, options)],
  ["kolejnosc", buildQuestionRound("kolejnosc", ORDERING, options)],
];

describe("a topic that is not a language", () => {
  it.each(rounds)("%s: nothing is marked or described as English", async (_, round) => {
    const { container } = play(round);
    // Flashcards load their chunk after the first render; memory marks the language once a card is open.
    await waitFor(() => expect(container.querySelector("[lang=pl], [aria-label='Zakryta karta']")).not.toBeNull());
    expect(container.querySelector("[lang^=en]")).toBeNull();
    expect(container.textContent).not.toMatch(/angielsk|po polsku|słówk|tłumaczeni/i);
  });

  it("flashcards show the topic's label and no speaker", async () => {
    play(rounds[0][1]);
    expect((await screen.findAllByText("Pojęcie")).length).toBeGreaterThan(0);
    expect(screen.queryByRole("button", { name: /Posłuchaj/ })).toBeNull();
  });

  it("test questions take as many options as they have, then explain the answer", () => {
    play({ game: "prawda-falsz", questions: [EXAM[0]] });
    expect(screen.getByText("Wybierz A, B albo C")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Tester/ }));
    expect(screen.getByRole("status").textContent).toContain("Poprawnie: A. Sponsor · Sponsor pilnuje opłacalności.");
    fireEvent.click(screen.getByRole("button", { name: "Dalej" }));
    expect(screen.getByRole("heading", { name: "Do powtórki" })).toBeTruthy();
  });

  it("a perfect round ends with the topic's own words", () => {
    play({ game: "prawda-falsz", questions: [EXAM[0]] });
    fireEvent.click(screen.getByRole("button", { name: /Sponsor/ }));
    fireEvent.click(screen.getByRole("button", { name: "Dalej" }));
    expect(screen.getByText(GENERAL.copy.allGood)).toBeTruthy();
  });
});
