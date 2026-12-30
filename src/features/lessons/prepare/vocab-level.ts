import type { CefrLevel } from "@/features/levels/levels";
import { CEFR_ORDER, levelMap, loadAllProfiles, loadTransparent } from "./cefr";
import type { PreparedLesson } from "./types";
import { englishSentences, levelOf, type LevelLookup } from "./vocab-tokens";

/**
 * Check B: TS port of scripts/cefr-vocab-check.py with a level parameter. Thresholds as in the python
 * (calibrated for B1); the sentence-length cap grows with
 * the level (python only knows B1 = 18 words).
 */
export const VOCAB_THRESHOLDS = { coverageMin: 0.95, bandMin: 0.6, aboveMax: 0.2 } as const;
const SENTENCE_MAX: Record<CefrLevel, number> = { A1: 12, A2: 15, B1: 18, B2: 22, C1: 25, C2: 25 };

export type VocabLevelResult = {
  ok: boolean;
  level: CefrLevel;
  coverage: number;
  sentences: number;
  tokens: number;
  meanSentence: number;
  hard: string[];
  items: { n: number; band: number; above: number; aboveList: string[] };
  issues: string[];
};

let cached: LevelLookup | null = null;

/** CEFR-J + Octanove + Polish-transparent words (A2), as loaded by the python script. */
export function loadLevels(): LevelLookup {
  return (cached ??= levelMap(loadAllProfiles(), loadTransparent()));
}

const atOrBelow = (level: CefrLevel | null, target: CefrLevel) => CEFR_ORDER[level ?? "C2"] <= CEFR_ORDER[target];

/**
 * English the student or teacher reads: notes, plan, exercise prompts and texts. `fix` prompts are
 * wrong on purpose, so their corrected answer is measured instead (deviation from the python, which
 * reads the markdown plan only).
 */
export function lessonText(lesson: Pick<PreparedLesson, "notesMd" | "planMd" | "exercises">): string {
  const exercises = lesson.exercises.flatMap((exercise) => [exercise.type === "fix" ? exercise.answers[0] : exercise.prompt.replace(/___/g, exercise.answers[0] ?? ""), exercise.context ?? ""]);
  return [lesson.notesMd, lesson.planMd, ...exercises].filter(Boolean).join("\n");
}

function topHard(tokens: readonly string[], levels: LevelLookup, level: CefrLevel): string[] {
  const counts = new Map<string, number>();
  for (const token of tokens) if (!atOrBelow(levelOf(token, levels), level)) counts.set(token, (counts.get(token) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([word, n]) => `${word}×${n}`);
}

/** New items: share exactly in the band (≥ 60%) and above it (≤ 20%), like the python's vocabulary table. */
function itemBand(entries: readonly string[], levels: LevelLookup, level: CefrLevel) {
  const rated = entries.map((entry) => {
    const word = entry.toLowerCase().replace(/\s*\(.*?\)/g, "").trim();
    return { word, level: levelOf(word, levels) ?? levelOf(word.split(" ").at(-1) ?? "", levels) };
  });
  const above = rated.filter((entry) => !atOrBelow(entry.level, level));
  const n = rated.length || 1;
  return { n: rated.length, band: rated.filter((entry) => entry.level === level).length / n, above: above.length / n, aboveList: above.map((entry) => `${entry.word}=${entry.level ?? ">B2?"}`) };
}

export function checkVocabLevel(text: string, itemWords: readonly string[], level: CefrLevel, levels: LevelLookup = loadLevels(), ignore: readonly string[] = []): VocabLevelResult {
  const sentences = englishSentences(text, levels, ignore);
  const tokens = sentences.flat();
  const coverage = tokens.length ? tokens.filter((token) => atOrBelow(levelOf(token, levels), level)).length / tokens.length : 0;
  const meanSentence = sentences.length ? tokens.length / sentences.length : 0;
  const items = itemBand(itemWords, levels, level);
  const issues: string[] = [];
  if (!tokens.length) issues.push("Brak angielskiego tekstu do oceny poziomu.");
  else {
    if (coverage < VOCAB_THRESHOLDS.coverageMin) issues.push(`Pokrycie ≤${level} ${(coverage * 100).toFixed(1)}% (min 95%); trudne: ${topHard(tokens, levels, level).join(", ")}.`);
    if (meanSentence > SENTENCE_MAX[level]) issues.push(`Średnie zdanie ${meanSentence.toFixed(1)} słów (max ${SENTENCE_MAX[level]}).`);
  }
  if (!items.n) issues.push("Brak nowych słówek (items).");
  else {
    if (items.band < VOCAB_THRESHOLDS.bandMin) issues.push(`Słówka w paśmie ${level}: ${(items.band * 100).toFixed(0)}% (min 60%); za łatwe albo za trudne.`);
    if (items.above > VOCAB_THRESHOLDS.aboveMax) issues.push(`Słówka ponad ${level}: ${(items.above * 100).toFixed(0)}% (max 20%): ${items.aboveList.join(", ")}.`);
  }
  return { ok: issues.length === 0, level, coverage, sentences: sentences.length, tokens: tokens.length, meanSentence, hard: topHard(tokens, levels, level), items, issues };
}

/** Check B for a prepared lesson: text = notes + plan + exercises; items = words and idioms. */
export function checkLessonVocab(lesson: PreparedLesson, level: CefrLevel, ignore: readonly string[] = [], levels?: LevelLookup): VocabLevelResult {
  const words = lesson.items.filter((item) => item.kind !== "irregular_verb").map((item) => item.en);
  return checkVocabLevel(lessonText(lesson), words, level, levels, ignore);
}
