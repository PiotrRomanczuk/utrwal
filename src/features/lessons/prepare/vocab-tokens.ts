import type { CefrLevel } from "@/features/levels/levels";
import { CEFR_ORDER } from "./cefr";
import { IRREGULAR } from "./irregular";

/** Tokenisation and lemma lookup ported 1:1 from scripts/cefr-vocab-check.py. */
export type LevelLookup = ReadonlyMap<string, CefrLevel>;

const SUFFIXES: Array<[string, string]> = [
  ["ies", "y"], ["es", ""], ["s", ""], ["ied", "y"], ["ed", ""], ["ed", "e"], ["ing", ""], ["ing", "e"], ["er", ""], ["est", ""], ["ly", ""],
];

/** don't → not, it's → it; ≤ 2 letters and non-words are dropped (python `normalise`). */
export function normaliseToken(raw: string): string | null {
  let token = raw.toLowerCase().replace(/’/g, "'");
  if (token.includes("'")) {
    const [head, tail] = [token.slice(0, token.indexOf("'")), token.slice(token.indexOf("'") + 1)];
    token = tail === "t" && head.endsWith("n") ? "not" : head;
  }
  if (token.length <= 2) return null;
  return /^\p{L}+$/u.test(token) || token.includes("-") ? token : null;
}

export function lemmaCandidates(token: string): string[] {
  const out = [token, IRREGULAR.get(token) ?? token];
  for (const [suffix, replacement] of SUFFIXES) {
    if (!token.endsWith(suffix) || token.length <= suffix.length + 1) continue;
    const stem = token.slice(0, -suffix.length);
    out.push(stem + replacement);
    if (stem.length > 2 && stem.at(-1) === stem.at(-2)) out.push(stem.slice(0, -1) + replacement); // stopped → stop
  }
  return out;
}

/** Lowest level among the token and its lemma candidates (receptive view); null when unknown. */
export function levelOf(word: string, levels: LevelLookup): CefrLevel | null {
  const found = lemmaCandidates(word).flatMap((candidate) => {
    const level = levels.get(candidate);
    return level ? [level] : [];
  });
  return found.length ? found.reduce((low, level) => (CEFR_ORDER[level] < CEFR_ORDER[low] ? level : low)) : null;
}

/**
 * English sentences of 4+ words where ≥ 60% of the words are known (drops Polish lines).
 * Deviation from the python: capitalised words inside a sentence (names, places) and the `ignore`
 * words (the student's first name) are left out instead of counting as unknown (C2).
 */
export function englishSentences(block: string, levels: LevelLookup, ignore: readonly string[] = []): string[][] {
  const skip = new Set(ignore.map((word) => word.toLowerCase()));
  const sentences: string[][] = [];
  for (const raw of block.split(/(?<=[.!?])\s+|\n/)) {
    if (/[ąćęłńóśźż]/i.test(raw)) continue;
    const tokens = raw.match(/[A-Za-z][A-Za-z'’-]*/g) ?? [];
    const words = tokens.flatMap((token, index) => {
      if (index > 0 && /^[A-Z][a-z]/.test(token) && !levelOf(token.toLowerCase(), levels)) return [];
      const word = normaliseToken(token);
      return word && !skip.has(word) ? [word] : [];
    });
    if (words.length < 4) continue;
    const known = words.filter((word) => levelOf(word, levels)).length;
    if (known / words.length < 0.6) continue;
    sentences.push(words);
  }
  return sentences;
}
