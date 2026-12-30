// @vitest-environment happy-dom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FLUSH_MS, type LiveEvent } from "./protocol";

vi.mock("./snapshot", () => ({
  takeSnapshot: () => ({ type: "snapshot", path: "/u/t", html: "<p>x</p>", width: 390, height: 760, scrollX: 0, scrollY: 0 }),
}));

import { StudentMirror } from "./student-mirror";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let batches: LiveEvent[][];

/** The server answers every batch with "the teacher is watching". */
function stubFetch() {
  batches = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (_url: string, init: { body: string }) => {
      batches.push((JSON.parse(init.body) as { events: LiveEvent[] }).events);
      return { json: async () => ({ watching: true }) };
    }),
  );
}

const count = (events: LiveEvent[], type: LiveEvent["type"]) => events.filter((event) => event.type === type).length;

async function tick(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

beforeEach(async () => {
  vi.useFakeTimers();
  stubFetch();
  document.body.innerHTML = '<div id="app"></div>';
  root = createRoot(document.getElementById("app")!);
  await act(async () => root.render(createElement(StudentMirror, { token: "t" })));
  // First heartbeat (nobody watching yet) is answered "watching": the page then streams.
  await tick(300);
});

afterEach(async () => {
  await act(async () => root.unmount());
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("StudentMirror batches", () => {
  it("starts with a bare hello, then sends one snapshot once the page is watched", async () => {
    expect(batches[0]).toEqual([{ type: "hello" }]);
    await tick(FLUSH_MS);
    expect(count(batches[1], "snapshot")).toBe(1);
  });

  it("never puts more than one snapshot in a batch, however much the page changes", async () => {
    await tick(FLUSH_MS);
    for (let i = 0; i < 5; i++) {
      document.body.append(document.createElement("p"));
      window.dispatchEvent(new Event("resize"));
      window.dispatchEvent(new Event("scroll"));
    }
    await tick(FLUSH_MS);
    for (const batch of batches) expect(count(batch, "snapshot")).toBeLessThanOrEqual(1);
  });

  it("keeps every click and scroll that happens between two flushes", async () => {
    await tick(FLUSH_MS);
    const before = batches.length;
    for (const x of [10, 20, 30]) document.dispatchEvent(Object.assign(new Event("pointerdown"), { clientX: x, clientY: 5 }));
    window.dispatchEvent(new Event("scroll"));
    await tick(FLUSH_MS);

    const sent = batches.slice(before).flat();
    expect(sent.filter((event) => event.type === "click")).toEqual([
      { type: "click", x: 10, y: 5 },
      { type: "click", x: 20, y: 5 },
      { type: "click", x: 30, y: 5 },
    ]);
    expect(count(sent, "scroll")).toBe(1);
    expect(batches.slice(before).every((batch) => count(batch, "snapshot") <= 1)).toBe(true);
  });

  it("sends only the latest typed value and does not repeat it in the next batch", async () => {
    await tick(FLUSH_MS);
    document.body.innerHTML = '<input id="a" aria-label="Słowo">';
    const input = document.querySelector<HTMLInputElement>("input")!;
    for (const value of ["h", "he", "hello"]) {
      input.value = value;
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }
    const before = batches.length;
    await tick(FLUSH_MS);
    await tick(FLUSH_MS);

    const typed = batches.slice(before).flat().filter((event) => event.type === "input");
    expect(typed).toEqual([{ type: "input", field: "Słowo", value: "hello" }]);
  });
});
