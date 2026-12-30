// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from "vitest";
import { LIVE_EVENT, reportedFrom, reportLive } from "./report";
import { inputEventFor } from "./typing";

function field(html: string): HTMLInputElement | HTMLTextAreaElement {
  document.body.innerHTML = html;
  return document.querySelector<HTMLInputElement | HTMLTextAreaElement>("input, textarea")!;
}

describe("inputEventFor", () => {
  it("names the field by its label and sends the current value", () => {
    const input = field('<label for="a">Druga forma</label><input id="a">');
    input.value = "brought";
    expect(inputEventFor(input)).toEqual({ type: "input", field: "Druga forma", value: "brought" });
  });

  it("falls back to aria-label, placeholder, then id", () => {
    expect(inputEventFor(field('<input aria-label="Słowo" placeholder="p">'))?.field).toBe("Słowo");
    expect(inputEventFor(field('<input placeholder="Wpisz zdanie">'))?.field).toBe("Wpisz zdanie");
    expect(inputEventFor(field('<input id="verb-past">'))?.field).toBe("verb-past");
  });

  it("caps the value at 300 characters and covers textareas", () => {
    const area = field("<textarea name='zdanie'></textarea>");
    area.value = "a".repeat(400);
    expect(inputEventFor(area)).toEqual({ type: "input", field: "zdanie", value: "a".repeat(300) });
  });

  it("ignores passwords, checkboxes and non-fields", () => {
    const secret = field('<input type="password" id="p">');
    secret.value = "hunter2";
    expect(inputEventFor(secret)).toBeNull();
    expect(inputEventFor(field('<input type="checkbox" id="c">'))).toBeNull();
    expect(inputEventFor(document.body)).toBeNull();
    expect(inputEventFor(null)).toBeNull();
  });
});

describe("reportLive", () => {
  const seen: unknown[] = [];
  const listener = (event: Event) => seen.push(reportedFrom(event));
  afterEach(() => {
    window.removeEventListener(LIVE_EVENT, listener);
    seen.length = 0;
  });

  it("hands played speech to whoever mirrors the page", () => {
    window.addEventListener(LIVE_EVENT, listener);
    reportLive({ type: "audio", text: "cardiovascular", isSlow: true });
    reportLive({ type: "audio", text: "", isSlow: false });
    expect(seen).toEqual([{ type: "audio", text: "cardiovascular", isSlow: true }]);
  });

  it("rejects foreign window events with the same name", () => {
    expect(reportedFrom(new CustomEvent(LIVE_EVENT, { detail: { type: "eval", text: "x" } }))).toBeNull();
    expect(reportedFrom(new Event(LIVE_EVENT))).toBeNull();
  });
});
