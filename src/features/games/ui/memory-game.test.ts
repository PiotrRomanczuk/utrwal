// @vitest-environment happy-dom
import { createElement } from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/features/practice/actions", () => ({ recordAttempt: vi.fn(async () => undefined) }));
vi.mock("@/features/events/tracking", () => ({ useTrack: () => () => undefined }));
vi.mock("next/link", () => ({ default: (props: { href: string; children?: unknown }) => createElement("a", { href: props.href }, props.children as never) }));

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }) }));

import { ENGLISH } from "../subjects/english";
import { MemoryGame } from "./memory-game";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const cards = [
  { id: "a", front: "dog", back: "pies" },
  { id: "b", front: "cat", back: "kot" },
] as never;
const deck = [
  { cardId: "a-en", itemId: "a", text: "dog" },
  { cardId: "a-pl", itemId: "a", text: "pies" },
  { cardId: "b-en", itemId: "b", text: "cat" },
  { cardId: "b-pl", itemId: "b", text: "kot" },
] as never;
const summary = { title: "t", pickerHref: "/p", backHref: "/b", backLabel: "wróć" };

describe("MemoryGame", () => {
  let container: HTMLDivElement;
  beforeEach(() => {
    vi.useFakeTimers();
    container = document.createElement("div");
    document.body.append(container);
  });
  afterEach(() => {
    vi.useRealTimers();
    container.remove();
  });

  it("keeps running after 5 minutes without a click and counts up", () => {
    const root = createRoot(container);
    act(() => {
      root.render(createElement(MemoryGame, { subject: ENGLISH, deck, cards, ctx: { token: "t", game: "memory" }, exitHref: "/x", summary }));
    });
    act(() => {
      vi.advanceTimersByTime(5 * 60 * 1000);
    });
    const timer = container.querySelector('[role="timer"]');
    expect(timer?.textContent).toBe("300 s");
    expect(container.querySelectorAll("button[aria-label='Zakryta karta']").length).toBe(4);
    act(() => root.unmount());
  });

  it("stops the stopwatch when the round is finished", () => {
    const root = createRoot(container);
    act(() => {
      root.render(createElement(MemoryGame, { subject: ENGLISH, deck, cards, ctx: { token: "t", game: "memory" }, exitHref: "/x", summary }));
    });
    expect(vi.getTimerCount()).toBe(1);
    // The deck renders a-en, a-pl, b-en, b-pl; opening them in order finds both pairs.
    for (let index = 0; index < 4; index += 1) {
      act(() => container.querySelectorAll("button")[index].click());
    }
    expect(container.querySelector('[role="timer"]')).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
    act(() => root.unmount());
  });
});
