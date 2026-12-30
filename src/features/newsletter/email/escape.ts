const ENTITIES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

/** Every piece of text that goes into mail HTML passes through here. */
export function esc(text: string): string {
  return text.replace(/[&<>"']/g, (char) => ENTITIES[char]);
}

/** Escapes, then allows one bit of markup the drafts use: **bold**. */
export function inlineHtml(text: string): string {
  return esc(text).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
}

/** **bold** → bold, for the plain-text version of a mail. */
export function inlineText(text: string): string {
  return text.replace(/\*\*(.+?)\*\*/g, "$1");
}

/** A textarea value → paragraphs: blank lines separate them, single line breaks are kept as spaces. */
export function splitParagraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((part) => part.replace(/\s*\n\s*/g, " ").trim())
    .filter(Boolean);
}
