// @vitest-environment happy-dom
import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useStopwatch } from "./use-stopwatch";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function Harness({ isRunning }: { isRunning: boolean }) {
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const seconds = useStopwatch(startedAt, setStartedAt, isRunning);
  return <output data-testid="seconds">{seconds}</output>;
}

let container: HTMLDivElement;
let root: Root;
const shown = () => container.querySelector("output")?.textContent;

function setHidden(isHidden: boolean) {
  Object.defineProperty(document, "hidden", { configurable: true, get: () => isHidden });
  act(() => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
}

const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms));

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-30T10:00:00Z"));
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  act(() => root.render(<Harness isRunning />));
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  setHidden(false);
  vi.useRealTimers();
});

describe("useStopwatch", () => {
  it("counts seconds while the tab is visible", () => {
    advance(3000);
    expect(shown()).toBe("3");
  });

  it("does not count the time the tab was hidden", () => {
    advance(3000);
    setHidden(true);
    advance(60_000);
    setHidden(false);
    advance(2000);
    expect(shown()).toBe("5");
  });

  it("stands still while hidden", () => {
    advance(2000);
    setHidden(true);
    advance(30_000);
    expect(shown()).toBe("2");
  });
});
