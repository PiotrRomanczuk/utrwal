import { MAX_FIELD, MAX_TYPED, type InputEvent } from "./protocol";

/** Field types whose content is typed text; checkboxes, files and passwords never stream. */
const TEXT_TYPES = new Set(["text", "search", "email", "url", "tel", "number", ""]);

function labelOf(field: HTMLInputElement | HTMLTextAreaElement): string {
  const ownLabel = field.labels?.[0]?.textContent?.trim();
  const named = field.getAttribute("aria-label") || ownLabel || field.placeholder || field.name || field.id;
  return (named || "pole").replace(/\s+/g, " ").slice(0, MAX_FIELD);
}

/** What the student is typing into `target`, or null when it is not a text field worth showing. */
export function inputEventFor(target: EventTarget | null): InputEvent | null {
  if (typeof HTMLTextAreaElement !== "undefined" && target instanceof HTMLTextAreaElement) {
    return { type: "input", field: labelOf(target), value: target.value.slice(0, MAX_TYPED) };
  }
  if (typeof HTMLInputElement === "undefined" || !(target instanceof HTMLInputElement)) return null;
  if (!TEXT_TYPES.has(target.getAttribute("type")?.toLowerCase() ?? "")) return null;
  return { type: "input", field: labelOf(target), value: target.value.slice(0, MAX_TYPED) };
}
