// @vitest-environment happy-dom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { VocabTable } from "./vocab-table";

vi.mock("@/features/events/tracking", () => ({ useTrack: () => vi.fn() }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe("VocabTable", () => {
  it("marks the English word as English and leaves the Polish translation alone", () => {
    act(() => root.render(<VocabTable words={[{ id: "w1", en: "borrow", pl: "pożyczyć", ipa: null }]} />));
    const cells = container.querySelectorAll("tbody td");
    expect(cells[0].getAttribute("lang")).toBe("en");
    expect(cells[0].textContent).toContain("borrow");
    expect(cells[1].closest("[lang=en]")).toBeNull();
    act(() => container.querySelector<HTMLButtonElement>("section button[aria-pressed]")!.click());
    expect(container.querySelectorAll("tbody td")[1].textContent).toBe("pożyczyć");
    expect(container.querySelectorAll("tbody td")[1].closest("[lang=en]")).toBeNull();
  });

  it("marks the speak button as Polish, though it sits in an English cell, and the English word inside its name as English", () => {
    vi.stubGlobal("speechSynthesis", {});
    vi.stubGlobal("SpeechSynthesisUtterance", class {});
    window.speechSynthesis = {} as SpeechSynthesis;
    Object.assign(window, { SpeechSynthesisUtterance: class {} });
    act(() => root.render(<VocabTable words={[{ id: "w1", en: "borrow", pl: "pożyczyć", ipa: null }]} />));
    const button = container.querySelector<HTMLButtonElement>("td button:not([aria-pressed])");
    expect(button?.hasAttribute("aria-label")).toBe(false);
    expect(button?.textContent).toBe("Posłuchaj: borrow");
    expect(button?.closest("[lang]")?.getAttribute("lang")).toBe("pl");
    expect(button?.closest("td")?.getAttribute("lang")).toBe("en");
    const word = button?.querySelector(".sr-only [lang]");
    expect(word?.getAttribute("lang")).toBe("en");
    expect(word?.textContent).toBe("borrow");
    vi.unstubAllGlobals();
  });
});
