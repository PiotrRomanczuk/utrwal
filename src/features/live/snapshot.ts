import type { SnapshotEvent } from "./protocol";

/**
 * Nodes that never matter for the picture. Next.js inlines its whole RSC payload as
 * <script> tags, which is most of the page's HTML; dropping it keeps a snapshot small.
 */
const NOT_VISIBLE = "script, noscript, link[rel=modulepreload], link[rel=preload]";

/**
 * Form values live in properties, not attributes, so outerHTML would show every field empty.
 * Copy each live control's current state onto its twin in the clone (same document order).
 */
function copyFormState(from: Element, to: Element) {
  const liveInputs = from.querySelectorAll<HTMLInputElement>("input");
  const copiedInputs = to.querySelectorAll<HTMLInputElement>("input");
  liveInputs.forEach((input, index) => {
    const copy = copiedInputs[index];
    if (input.type === "checkbox" || input.type === "radio") {
      if (input.checked) copy.setAttribute("checked", "");
      else copy.removeAttribute("checked");
    } else if (input.type === "password") {
      copy.removeAttribute("value");
    } else {
      copy.setAttribute("value", input.value);
    }
  });
  const copiedAreas = to.querySelectorAll<HTMLTextAreaElement>("textarea");
  from.querySelectorAll<HTMLTextAreaElement>("textarea").forEach((area, index) => {
    copiedAreas[index].textContent = area.value;
  });
  const copiedSelects = to.querySelectorAll<HTMLSelectElement>("select");
  from.querySelectorAll<HTMLSelectElement>("select").forEach((select, index) => {
    const copiedOptions = copiedSelects[index].querySelectorAll("option");
    Array.from(select.options).forEach((option, optionIndex) => {
      if (option.selected) copiedOptions[optionIndex]?.setAttribute("selected", "");
      else copiedOptions[optionIndex]?.removeAttribute("selected");
    });
  });
}

/** Serialize the student's current page without touching her live DOM. */
export function takeSnapshot(doc: Document, win: Window): SnapshotEvent {
  const copy = doc.documentElement.cloneNode(true) as HTMLElement;
  copyFormState(doc.documentElement, copy);
  for (const node of copy.querySelectorAll(NOT_VISIBLE)) node.remove();
  return {
    type: "snapshot",
    path: win.location.pathname,
    html: copy.outerHTML,
    width: win.innerWidth,
    height: win.innerHeight,
    scrollX: Math.round(win.scrollX),
    scrollY: Math.round(win.scrollY),
  };
}

/**
 * The snapshot HTML comes from the student's browser, so anyone holding her link can send any markup.
 * Scripts never run in the sandboxed iframe, but the teacher's browser would still fetch whatever the
 * markup points at (her IP and the moment she watches) or follow a refresh. Only same-origin styles,
 * images and fonts may load; everything else is refused.
 */
export const VIEWER_CSP = "default-src 'none'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; font-src 'self'";

/** Elements that run, embed or redirect, plus the student's own <base> and every http-equiv. */
const UNSAFE_ELEMENTS = "iframe, frame, frameset, object, embed, base, meta[http-equiv]";
/** Link types that make the browser contact a host without CSP stopping it. */
const UNSAFE_LINKS = new Set(["dns-prefetch", "preconnect", "prefetch", "prerender"]);
const URL_ATTRIBUTES = ["href", "src", "action", "formaction", "xlink:href"];

/** Browsers ignore control characters and spaces inside a URL, so "java\tscript:" still runs. */
function isJavascriptUrl(value: string): boolean {
  const visible = Array.from(value).filter((char) => char.charCodeAt(0) > 0x20).join("");
  return visible.toLowerCase().startsWith("javascript:");
}

function stripUnsafe(parsed: Document) {
  for (const node of parsed.querySelectorAll(UNSAFE_ELEMENTS)) node.remove();
  for (const link of parsed.querySelectorAll("link[rel]")) {
    const types = (link.getAttribute("rel") ?? "").toLowerCase().split(/\s+/);
    if (types.some((type) => UNSAFE_LINKS.has(type))) link.remove();
  }
  for (const element of parsed.querySelectorAll("*")) {
    for (const { name, value } of Array.from(element.attributes)) {
      const lower = name.toLowerCase();
      if (lower.startsWith("on") || (URL_ATTRIBUTES.includes(lower) && isJavascriptUrl(value))) element.removeAttribute(name);
    }
  }
}

function policyMeta(doc: Document): HTMLMetaElement {
  const meta = doc.createElement("meta");
  meta.setAttribute("http-equiv", "Content-Security-Policy");
  meta.setAttribute("content", VIEWER_CSP);
  return meta;
}

/**
 * Put the policy into the teacher's frame before its first snapshot. A <meta> CSP inserted together
 * with a whole new tree comes too late for a <link rel=stylesheet> in that tree (Chromium fetched it,
 * checked 2026-11-30); a policy already in the document applies to every later tree, as a meta policy
 * stays in force after its element is gone.
 */
export function lockViewerFrame(doc: Document) {
  if (doc.querySelector('meta[http-equiv="Content-Security-Policy"]')) return;
  doc.head.prepend(policyMeta(doc));
}

/** Make a student snapshot safe and self-contained for the teacher's iframe. */
export function prepareForViewer(html: string, origin: string): string {
  const parsed = new DOMParser().parseFromString(html, "text/html");
  for (const node of parsed.querySelectorAll(NOT_VISIBLE)) node.remove();
  stripUnsafe(parsed);
  // Our own <base> (the student's was dropped above) resolves /_next/static stylesheets against the app.
  const base = parsed.createElement("base");
  base.setAttribute("href", `${origin}/`);
  parsed.head.prepend(base);
  // First in <head>, so the policy is in force before any element below it starts a fetch.
  parsed.head.prepend(policyMeta(parsed));
  // Never let the mirrored page act: no navigation, no focus, no text cursor. Only <html> hides its
  // scrollbars: the body is one screen tall and its content overflows it, so a clipped body would
  // make the page unscrollable and the teacher would never see below the first screen.
  const style = parsed.createElement("style");
  style.textContent = "html{overflow:hidden!important}html,body{pointer-events:none!important;caret-color:transparent!important}";
  parsed.head.append(style);
  return `<!doctype html>${parsed.documentElement.outerHTML}`;
}

const ITEM_MARK = /data-live-item="([0-9a-f-]{36})"/g;

/** Matura items on the mirrored screen, in page order; the student's page marks each with data-live-item. */
export function liveItemIds(html: string | undefined): string[] {
  if (!html) return [];
  return [...new Set([...html.matchAll(ITEM_MARK)].map((match) => match[1]))];
}
