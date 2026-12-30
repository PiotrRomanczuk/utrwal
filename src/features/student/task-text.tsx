export type TextPart = { kind: "text"; value: string } | { kind: "link"; href: string; label: string };

const URL_PATTERN = /https?:\/\/[^\s<>"]+/g;
// Sentence punctuation right after a URL belongs to the sentence, not the link.
const TRAILING_PUNCTUATION = /[.,;:!?)\]]+$/;

/** Splits task text into plain pieces and http(s) links labelled with their hostname. */
export function splitLinks(text: string): TextPart[] {
  const parts: TextPart[] = [];
  let cursor = 0;
  for (const match of text.matchAll(URL_PATTERN)) {
    const raw = match[0].replace(TRAILING_PUNCTUATION, "");
    const label = hostnameOf(raw);
    if (!label) continue;
    if (match.index > cursor) parts.push({ kind: "text", value: text.slice(cursor, match.index) });
    parts.push({ kind: "link", href: raw, label });
    cursor = match.index + raw.length;
  }
  if (cursor < text.length) parts.push({ kind: "text", value: text.slice(cursor) });
  return parts;
}

function hostnameOf(url: string): string | null {
  try {
    return new URL(url).hostname.replace(/^www\./, "") || null;
  } catch {
    return null;
  }
}

/** Task text with tappable links. Rendered inside the task's label: a link is its own interactive element there, so tapping it opens the link and does not toggle the checkbox. */
export function TaskText({ text }: { text: string }) {
  return splitLinks(text).map((part, index) =>
    part.kind === "text" ? (
      <span key={index}>{part.value}</span>
    ) : (
      <a
        key={index}
        href={part.href}
        target="_blank"
        rel="noopener"
        className="break-all text-accent underline underline-offset-4"
      >
        {part.label}
      </a>
    ),
  );
}
