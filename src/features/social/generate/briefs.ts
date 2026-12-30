import { readFileSync } from "node:fs";
import pool from "../pools/matura-b2.json";

/** What one post should be about; the model fills in the rest within the schema. */
export type Brief =
  | { kind: "word"; words: string[] }
  | { kind: "mistake"; correction: string }
  | { kind: "quiz"; prompt: string; answer: string; explanation?: string };

export type BriefKind = Brief["kind"];

/** Output of `npm run social:material` (anonymised, never names a student). */
export type Material = {
  corrections: string[];
  sentences: Array<{ type: string; prompt: string; answers: string[]; explanation?: string | null }>;
  alreadyCovered: Array<{ topic: string }>;
};

export function readMaterial(path: string | undefined): Material {
  if (!path) return { corrections: [], sentences: [], alreadyCovered: [] };
  return JSON.parse(readFileSync(path, "utf8")) as Material;
}

/** Deterministic shuffle so a seed reproduces the same batch. */
function shuffled<T>(items: readonly T[], seed: number): T[] {
  const out = [...items];
  let state = seed || 1;
  for (let index = out.length - 1; index > 0; index -= 1) {
    state = (state * 1103515245 + 12345) % 2147483648;
    const other = state % (index + 1);
    [out[index], out[other]] = [out[other], out[index]];
  }
  return out;
}

export function nextWords(used: ReadonlySet<string>, count: number, seed: number): string[] {
  const fresh = pool.words.map((entry) => entry.word).filter((word) => !used.has(word));
  return shuffled(fresh, seed).slice(0, count);
}

/** One brief per requested post, cycling through the kinds; a kind with no material is skipped. */
export function buildBriefs(kinds: BriefKind[], count: number, material: Material, usedWords: ReadonlySet<string>, seed: number): Brief[] {
  // Real wrong sentences from "fix" exercises first; free-text corrections only when those run out.
  const fixes = material.sentences.filter((sentence) => sentence.type === "fix" && sentence.answers.length > 0).map((fix) => `~~${fix.prompt}~~ → **${fix.answers[0]}**${fix.explanation ? ` (${fix.explanation})` : ""}`);
  const corrections = [...shuffled(fixes, seed), ...shuffled(material.corrections, seed)];
  const gaps = shuffled(
    material.sentences.filter((sentence) => sentence.type === "gap" && sentence.answers.length > 0 && sentence.prompt.includes("___")),
    seed + 1,
  );
  const used = new Set(usedWords);
  const briefs: Brief[] = [];
  let step = 0;
  while (briefs.length < count && step < count * kinds.length) {
    const kind = kinds[step % kinds.length];
    step += 1;
    if (kind === "word") {
      const words = nextWords(used, 3, seed + step);
      if (words.length < 3) continue;
      words.forEach((word) => used.add(word));
      briefs.push({ kind, words });
    } else if (kind === "mistake") {
      const correction = corrections.shift();
      if (correction) briefs.push({ kind, correction });
    } else {
      const gap = gaps.shift();
      if (gap) briefs.push({ kind, prompt: gap.prompt, answer: gap.answers[0], explanation: gap.explanation ?? undefined });
    }
  }
  return briefs;
}
