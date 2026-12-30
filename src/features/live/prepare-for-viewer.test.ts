// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { lockViewerFrame, prepareForViewer, VIEWER_CSP } from "./snapshot";

const ORIGIN = "https://example.test";

/** What a student page (or someone holding her link) could send as a snapshot. */
const HOSTILE = `<html><head>
  <meta http-equiv="refresh" content="0;url=https://evil.test/">
  <meta http-equiv="Content-Security-Policy" content="default-src *">
  <meta charset="utf-8">
  <base href="https://evil.test/">
  <script>alert(1)</script>
</head><body class="bg-canvas" onload="steal()">
  <h1 class="text-ink" style="color: rgb(1, 2, 3)">Lekcja 5</h1>
  <img src="/icon.png" alt="x" onerror="steal()">
  <img src="data:image/png;base64,AAAA" alt="y" ONLOAD="steal()">
  <svg><circle r="4" onmouseover="steal()"></circle><a xlink:href="javascript:steal()"><text>t</text></a></svg>
  <a href="javascript:steal()">link</a>
  <a href=" JaVa&#x09;ScRiPt:steal()">tabbed</a>
  <a href="/u/abc/lekcje">ok</a>
  <form action="javascript:steal()"><button formaction="javascript:steal()">Wyślij</button></form>
  <iframe src="https://evil.test/frame"></iframe>
  <object data="https://evil.test/o"></object>
  <embed src="https://evil.test/e">
  <link rel="dns-prefetch" href="https://evil.test">
  <link rel="stylesheet" href="/_next/static/css/app.css">
</body></html>`;

function viewerDoc(html = HOSTILE): Document {
  return new DOMParser().parseFromString(prepareForViewer(html, ORIGIN), "text/html");
}

function allAttributeNames(doc: Document): string[] {
  return Array.from(doc.querySelectorAll("*")).flatMap((el) => Array.from(el.attributes, (a) => a.name.toLowerCase()));
}

describe("prepareForViewer", () => {
  it("puts the CSP meta first in <head>", () => {
    const first = viewerDoc().head.firstElementChild;
    expect(first?.tagName.toLowerCase()).toBe("meta");
    expect(first?.getAttribute("http-equiv")).toBe("Content-Security-Policy");
    expect(first?.getAttribute("content")).toBe(VIEWER_CSP);
    expect(VIEWER_CSP).toContain("default-src 'none'");
  });

  it("creates the CSP even when the snapshot has no <head>", () => {
    const first = viewerDoc("<p>bez nagłówka</p>").head.firstElementChild;
    expect(first?.getAttribute("http-equiv")).toBe("Content-Security-Policy");
  });

  it("keeps only its own CSP among http-equiv metas (no refresh)", () => {
    const doc = viewerDoc();
    const equiv = doc.querySelectorAll("meta[http-equiv]");
    expect(equiv).toHaveLength(1);
    expect(doc.documentElement.outerHTML).not.toMatch(/refresh/i);
    expect(doc.querySelector("meta[charset]")).not.toBeNull();
  });

  it("drops every on* handler, whatever the case and also in SVG", () => {
    const names = allAttributeNames(viewerDoc());
    expect(names.filter((name) => name.startsWith("on"))).toEqual([]);
    expect(viewerDoc().documentElement.outerHTML).not.toContain("steal");
  });

  it("drops script, iframe, object, embed and the student's base", () => {
    const doc = viewerDoc();
    for (const tag of ["script", "iframe", "object", "embed"]) expect(doc.querySelector(tag), tag).toBeNull();
    const bases = Array.from(doc.querySelectorAll("base"), (b) => b.getAttribute("href"));
    expect(bases).toEqual([`${ORIGIN}/`]);
    expect(doc.querySelector('link[rel="dns-prefetch"]')).toBeNull();
  });

  it("drops javascript: URLs in href, xlink:href, action and formaction", () => {
    const html = viewerDoc().documentElement.outerHTML;
    expect(html).not.toMatch(/javascript:/i);
    expect(html).not.toMatch(/java\s*script/i);
  });

  it("locks a fresh frame with the policy once, before any snapshot", () => {
    const frame = document.implementation.createHTMLDocument("frame");
    lockViewerFrame(frame);
    lockViewerFrame(frame);
    const policies = frame.querySelectorAll('meta[http-equiv="Content-Security-Policy"]');
    expect(policies).toHaveLength(1);
    expect(policies[0].getAttribute("content")).toBe(VIEWER_CSP);
    expect(frame.head.firstElementChild).toBe(policies[0]);
  });

  it("keeps the picture: text, classes, inline styles, images and stylesheets", () => {
    const doc = viewerDoc();
    const heading = doc.querySelector("h1");
    expect(heading?.textContent).toBe("Lekcja 5");
    expect(heading?.getAttribute("class")).toBe("text-ink");
    expect(heading?.getAttribute("style")).toBe("color: rgb(1, 2, 3)");
    expect(doc.body.getAttribute("class")).toBe("bg-canvas");
    expect(doc.querySelectorAll("img")).toHaveLength(2);
    expect(doc.querySelector('a[href="/u/abc/lekcje"]')?.textContent).toBe("ok");
    expect(doc.querySelector('link[rel="stylesheet"]')?.getAttribute("href")).toBe("/_next/static/css/app.css");
    expect(doc.querySelector("circle")?.getAttribute("r")).toBe("4");
  });
});
