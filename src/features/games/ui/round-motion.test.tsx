// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProgressSegments } from "@/components/ui/progress-segments";
import { ENGLISH } from "../subjects/english";
import type { RoundResult } from "../types";
import { DictationGame } from "./dictation-game";
import { RoundSummary } from "./round-summary";
import type { GameProps } from "./shared";

const { refresh, speak } = vi.hoisted(() => ({ refresh: vi.fn(), speak: vi.fn() }));
vi.mock("@/features/practice/actions", () => ({ recordAttempt: vi.fn(() => Promise.resolve()) }));
vi.mock("@/features/events/actions", () => ({ trackStudentEvent: vi.fn(() => Promise.resolve()) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
vi.mock("@/lib/speech", () => ({ isSpeechSupported: () => true, speak }));

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

const summary: GameProps["summary"] = { title: "Quiz", pickerHref: "/p", backHref: "/b", backLabel: "Wróć" };
const props = { subject: ENGLISH, ctx: { token: "t", game: "quiz" } as GameProps["ctx"], exitHref: "/x", summary };
const button = (name: string | RegExp) => screen.getByRole("button", { name });

describe("dictation sound wave", () => {
  const start = () => {
    render(<DictationGame {...props} questions={[{ itemId: "d", answer: "borrow", hint: "pożyczyć" }]} />);
    fireEvent.click(button("Posłuchaj"));
  };

  it("runs until the speech ends", () => {
    start();
    expect(screen.queryByTestId("sound-wave")).not.toBeNull();
    act(() => speak.mock.calls[0][1].onEnd());
    expect(screen.queryByTestId("sound-wave")).toBeNull();
  });

  it("ignores the late end of a text that was cut off by the next one", () => {
    start();
    fireEvent.click(button("Wolniej"));
    act(() => speak.mock.calls[0][1].onEnd());
    expect(screen.queryByTestId("sound-wave")).not.toBeNull();
  });

  it("stops by itself when the browser never reports the end", () => {
    vi.useFakeTimers();
    start();
    act(() => vi.advanceTimersByTime(5000));
    expect(screen.queryByTestId("sound-wave")).toBeNull();
  });
});

describe("round summary", () => {
  const result = (key: string, isCorrect: boolean): RoundResult => ({ key, label: key, solution: key, isCorrect, promptLang: "en", answerLang: "pl" });

  it("bursts only for a round without mistakes", () => {
    const { rerender } = render(<RoundSummary {...summary} subject={ENGLISH} results={[result("1", true)]} />);
    expect(screen.queryByTestId("perfect-burst")).not.toBeNull();
    rerender(<RoundSummary {...summary} subject={ENGLISH} results={[result("1", true), result("2", false)]} />);
    expect(screen.queryByTestId("perfect-burst")).toBeNull();
    rerender(<RoundSummary {...summary} subject={ENGLISH} results={[]} />);
    expect(screen.queryByTestId("perfect-burst")).toBeNull();
  });

  it("starts at the top, where the score is", () => {
    // Newer Chrome returns a Promise from scrollTo; leaving the summary must not call it as a cleanup.
    const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation((() => Promise.resolve()) as unknown as typeof window.scrollTo);
    const { unmount } = render(<RoundSummary {...summary} subject={ENGLISH} results={[result("1", true)]} />);
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "instant" });
    expect(unmount).not.toThrow();
  });

  it("\"Jeszcze raz\" asks for a new round", () => {
    render(<RoundSummary {...summary} subject={ENGLISH} results={[result("1", true)]} />);
    fireEvent.click(button("Jeszcze raz"));
    expect(refresh).toHaveBeenCalledTimes(1);
  });
});

it("fills only the answered progress segments", () => {
  const { container } = render(<ProgressSegments segments={["done", "review", "current", "todo"]} position={3} />);
  expect(container.querySelectorAll(".animate-grow")).toHaveLength(2);
  expect(screen.getByText("3/4")).toBeTruthy();
});
