// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { recordAttempt } from "@/features/practice/actions";
import type { OrderQuestion } from "../logic/order";
import { ENGLISH } from "../subjects/english";
import { OrderGame } from "./order-game";

vi.mock("@/features/practice/actions", () => ({ recordAttempt: vi.fn(() => Promise.resolve()) }));
vi.mock("@/features/events/actions", () => ({ trackStudentEvent: vi.fn(() => Promise.resolve()) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const questions: OrderQuestion[] = [
  { exerciseId: "o1", prompt: "Tea", steps: ["boil", "pour", "wait", "drink"], start: [3, 1, 0, 2], explanation: "Water first." },
  { exerciseId: "o2", prompt: "Bread", steps: ["mix", "bake", "eat"], start: [2, 0, 1], explanation: "" },
];

beforeEach(() => {
  vi.mocked(recordAttempt).mockClear();
  render(<OrderGame subject={ENGLISH} questions={questions} ctx={{ token: "t", game: "kolejnosc" }} exitHref="/x" summary={{ title: "Koniec", pickerHref: "/p", backHref: "/b", backLabel: "Wróć" }} />);
});
afterEach(cleanup);

const press = (...keys: string[]) => keys.forEach((key) => fireEvent.keyDown(document.activeElement ?? document.body, { key }));
const rows = () => within(screen.getByTestId("order-steps")).getAllByRole("button");
const steps = () => rows().map((row) => row.querySelector("[lang=en]")?.textContent);
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));

describe("OrderGame", () => {
  it("is played with keys alone: two numbers move a step, S checks", () => {
    expect(steps()).toEqual(["drink", "pour", "boil", "wait"]);
    press("3", "1");
    expect(steps()).toEqual(["boil", "drink", "pour", "wait"]);
    press("2", "4", "s");
    expect(screen.getByRole("status").textContent).toContain("Dobrze.");
    expect(vi.mocked(recordAttempt)).toHaveBeenCalledWith("t", expect.objectContaining({ exerciseId: "o1", isCorrect: true, answer: undefined }));
    click("Dalej");
    expect(steps()).toEqual(["eat", "mix", "bake"]);
  });

  it("moves the picked step with arrows, stops at the edge and lets go with Escape", () => {
    press("3", "ArrowUp", "ArrowUp", "ArrowUp");
    expect(steps()).toEqual(["boil", "drink", "pour", "wait"]);
    expect(document.activeElement?.textContent).toContain("boil");
    press("Escape");
    expect(rows().every((row) => row.getAttribute("aria-pressed") === "false")).toBe(true);
  });

  it("moves a step with two clicks, and the same step twice changes nothing", () => {
    fireEvent.click(rows()[0]);
    fireEvent.click(rows()[3]);
    expect(steps()).toEqual(["pour", "boil", "wait", "drink"]);
    fireEvent.click(rows()[0]);
    fireEvent.click(rows()[0]);
    expect(steps()).toEqual(["pour", "boil", "wait", "drink"]);
  });

  it("shows the right order after a mistake and where each step had been", () => {
    click("Sprawdź");
    expect(steps()).toEqual(["boil", "pour", "wait", "drink"]);
    expect(rows().map((row) => /było \d|Na miejscu/.exec(row.textContent ?? "")?.[0])).toEqual(["było 3", "Na miejscu", "było 4", "było 1"]);
    expect(vi.mocked(recordAttempt)).toHaveBeenCalledWith("t", expect.objectContaining({ isCorrect: false, answer: "1. drink 2. pour 3. boil 4. wait" }));
    expect(screen.getByRole("status").textContent).toContain("Water first.");
  });

  it("puts the first step on top as a hint, and Nie wiem shows the order without verdicts", () => {
    click("Podpowiedź");
    expect(steps()[0]).toBe("boil");
    click("Nie wiem");
    expect(steps()).toEqual(["boil", "pour", "wait", "drink"]);
    expect(screen.queryByText(/było/)).toBeNull();
    expect(vi.mocked(recordAttempt)).toHaveBeenCalledWith("t", expect.objectContaining({ isCorrect: false, answer: "—", usedHint: true }));
  });
});
