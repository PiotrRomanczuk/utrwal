import { PLACEMENT_LEVELS, type PlacementLevel } from "@/features/placement/levels";
import type { IssueContent, LevelBlock, Mistake } from "./content";
import type { DraftText } from "./draft-prompt";
import { pickLevelBlock, pickMistake, type WordCandidate } from "./pick";

export type DraftDeps = {
  pool: readonly Mistake[];
  used: { mistakeKeys: ReadonlySet<string>; words: ReadonlySet<string> };
  candidates: (level: PlacementLevel) => Promise<WordCandidate[]>;
  /** Writes subject, preheader and paragraphs for the mistake (the model, or the fallback). */
  write: (mistake: Mistake) => Promise<DraftText>;
  /** Student first names; a text containing one is replaced by the fallback (no lesson leaks into a mail). */
  names: readonly string[];
  fallback: (mistake: Mistake) => DraftText;
  seed: number;
};

/** Picks the week's mistake and words, then has the text written; levels without enough words are left out. */
export async function buildDraft(deps: DraftDeps): Promise<{ subject: string; preheader: string; content: IssueContent }> {
  const mistake = pickMistake(deps.pool, deps.used.mistakeKeys);
  const levels: Partial<Record<PlacementLevel, LevelBlock>> = {};
  const usedWords = new Set(deps.used.words);
  for (const [index, level] of PLACEMENT_LEVELS.entries()) {
    const block = pickLevelBlock(await deps.candidates(level), usedWords, deps.seed + index);
    if (!block) continue;
    levels[level] = block;
    for (const word of block.words) usedWords.add(word.en.toLowerCase());
  }
  let text = await deps.write(mistake);
  if (mentionsName([text.subject, text.preheader, ...text.paragraphs], deps.names)) text = deps.fallback(mistake);
  return { subject: text.subject, preheader: text.preheader, content: { mistake: { key: mistake.key, wrong: mistake.wrong, right: mistake.right, paragraphs: text.paragraphs }, levels } };
}

export function mentionsName(texts: readonly string[], names: readonly string[]): boolean {
  const joined = texts.join(" ");
  return names.some((name) => {
    const escaped = name.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return escaped.length > 1 && new RegExp(`(^|[^\\p{L}])${escaped}([^\\p{L}]|$)`, "iu").test(joined);
  });
}
