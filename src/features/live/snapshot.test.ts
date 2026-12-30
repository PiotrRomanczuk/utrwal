// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from "vitest";
import { liveItemIds, prepareForViewer, takeSnapshot } from "./snapshot";

function type(field: HTMLInputElement | HTMLTextAreaElement, text: string) {
  // What a browser does on typing: the property changes, the attribute does not.
  field.value = text;
  field.dispatchEvent(new Event("input", { bubbles: true }));
}

describe("takeSnapshot", () => {
  beforeEach(() => {
    document.head.innerHTML = '<link rel="icon" href="/icon.png"><link rel="modulepreload" href="/x.js">';
    document.body.innerHTML = `
      <label for="answer">Twoja odpowiedź</label><input id="answer" type="text">
      <input type="password" id="secret">
      <input type="checkbox" id="box">
      <textarea id="note"></textarea>
      <select id="pick"><option>a</option><option>b</option></select>
      <script>self.__next_f.push([1, "${"x".repeat(5_000)}"])</script>`;
  });

  it("puts what the student typed into the HTML the teacher receives", () => {
    type(document.querySelector<HTMLInputElement>("#answer")!, "she used to");
    type(document.querySelector<HTMLTextAreaElement>("#note")!, "kill two birds");
    document.querySelector<HTMLInputElement>("#box")!.checked = true;
    document.querySelector<HTMLSelectElement>("#pick")!.selectedIndex = 1;

    const { html } = takeSnapshot(document, window);
    const parsed = new DOMParser().parseFromString(html, "text/html");
    expect(parsed.querySelector("#answer")?.getAttribute("value")).toBe("she used to");
    expect(parsed.querySelector("#note")?.textContent).toBe("kill two birds");
    expect(parsed.querySelector("#box")?.hasAttribute("checked")).toBe(true);
    expect(parsed.querySelectorAll("option")[1].hasAttribute("selected")).toBe(true);
  });

  it("survives the teacher's iframe pipeline as a visible value", () => {
    type(document.querySelector<HTMLInputElement>("#answer")!, "deterred");
    const viewer = prepareForViewer(takeSnapshot(document, window).html, "https://example.test");
    const frameDoc = new DOMParser().parseFromString(viewer, "text/html");
    const shown = document.importNode(frameDoc.querySelector<HTMLInputElement>("#answer")!, true);
    expect(shown.value).toBe("deterred");
  });

  it("never sends passwords and leaves the student's own page untouched", () => {
    type(document.querySelector<HTMLInputElement>("#secret")!, "hunter2");
    type(document.querySelector<HTMLInputElement>("#answer")!, "earth");
    const { html } = takeSnapshot(document, window);
    expect(html).not.toContain("hunter2");
    expect(document.querySelector("#answer")?.hasAttribute("value")).toBe(false);
  });

  it("drops scripts and preloads so the snapshot stays small", () => {
    const { html } = takeSnapshot(document, window);
    expect(html).not.toContain("__next_f");
    expect(html).not.toContain("modulepreload");
    expect(html).toContain('rel="icon"');
    expect(html.length).toBeLessThan(2_000);
  });
});

describe("liveItemIds", () => {
  const a = "11111111-1111-4111-8111-111111111111";
  const b = "22222222-2222-4222-8222-222222222222";

  it("lists the marked matura items in page order, once each, and survives a snapshot", () => {
    document.body.innerHTML = `<form data-live-item="${b}"><input></form><section data-live-item="${a}"></section><section data-live-item="${b}"></section>`;
    expect(liveItemIds(takeSnapshot(document, window).html)).toEqual([b, a]);
  });

  it("is empty for pages without matura items", () => {
    expect(liveItemIds("<main><p>Fiszki</p></main>")).toEqual([]);
    expect(liveItemIds(undefined)).toEqual([]);
  });
});
