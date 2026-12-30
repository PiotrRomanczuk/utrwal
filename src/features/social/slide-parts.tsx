import type { SlideColors } from "./slide-tokens";

// Building blocks rendered by Satori (next/og): flexbox only, Tailwind through `tw`.
// Satori has no box-decoration-break, so a highlighted phrase is one box per word. Spacing must come
// from the container's gap: per-word margins make Satori wrap lines shorter and shorter.

export const display = "font-serif font-extrabold";

function splitWords(text: string): string[] {
  return text.split(/\s+/).filter(Boolean);
}

/** Word positions of `phrase` inside `words` (case-insensitive, punctuation on the edges ignored). */
function phraseRange(words: string[], phrase: string | undefined): [number, number] | null {
  if (!phrase) return null;
  const strip = (word: string) => word.toLowerCase().replace(/^[„"'(]+|[”"'),.!?:;]+$/g, "");
  const target = splitWords(phrase).map(strip);
  for (let start = 0; start + target.length <= words.length; start += 1) {
    if (target.every((word, offset) => strip(words[start + offset]) === word)) return [start, start + target.length];
  }
  return null;
}

type MarkedTextProps = { text: string; highlight?: string; colors: SlideColors; size: number; leading: number; tw?: string; radius?: number };

/** Running text with an optional highlighted phrase; wraps word by word like a highlighter stroke. */
export function MarkedText({ text, highlight, colors, size, leading, tw = "", radius = 8 }: MarkedTextProps) {
  const words = splitWords(text);
  const range = phraseRange(words, highlight);
  const gap = Math.round(size * 0.26);
  return (
    // columnGap as a style on purpose: Satori's Tailwind has no gap utilities and the value follows the font size.
    <div tw={`flex flex-wrap text-[${size}px] leading-[${leading}] ${tw}`} style={{ columnGap: gap }}>
      {words.map((word, index) => {
        const isMarked = range !== null && index >= range[0] && index < range[1];
        const marked = isMarked ? `bg-[${colors.hl}] text-[${colors.hlInk}] px-[6px] py-[2px] rounded-[${radius}px]` : "";
        return (
          <div key={`${index}-${word}`} tw={`flex ${marked}`}>
            {word}
          </div>
        );
      })}
    </div>
  );
}

/** Circle with an X (bad) or a tick (ok); the shape, not the colour, carries the meaning. */
export function MarkIcon({ kind, color, size = 40 }: { kind: "bad" | "ok"; color: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" stroke={color} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="20" cy="20" r="17.5" />
      {kind === "bad" ? <path d="M13.5 13.5l13 13M26.5 13.5l-13 13" /> : <path d="M12 20.5l5.5 5.5L28 14" />}
    </svg>
  );
}

/** Uppercase label with its icon above a sentence on the mistake slide. */
export function MarkLabel({ kind, colors }: { kind: "bad" | "ok"; colors: SlideColors }) {
  const color = kind === "bad" ? colors.bad : colors.ok;
  return (
    <div tw={`flex items-center text-[26px] font-semibold uppercase tracking-[2.6px] text-[${color}]`}>
      <MarkIcon kind={kind} color={color} />
      <div tw="flex ml-[14px]">{kind === "bad" ? "źle" : "dobrze"}</div>
    </div>
  );
}
