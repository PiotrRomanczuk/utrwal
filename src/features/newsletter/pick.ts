import { createRng, shuffle } from "@/lib/shuffle";
import type { IssueWord, LevelBlock, Mistake } from "./content";

/** The first mistake of the pool not used by an earlier issue; when all are used, the pool starts again. */
export function pickMistake(pool: readonly Mistake[], usedKeys: ReadonlySet<string>): Mistake {
  return pool.find((mistake) => !usedKeys.has(mistake.key)) ?? pool[0];
}

export type WordCandidate = IssueWord & { isVerified: boolean; examCount: number };

const WORDS_PER_LEVEL = 3;

/**
 * Three words for one level: verified entries and exam words first, never a word an earlier issue used,
 * and distinct Polish meanings so the quiz has one right answer. Null when the level has too few candidates.
 */
export function pickLevelBlock(candidates: readonly WordCandidate[], usedWords: ReadonlySet<string>, seed: number): LevelBlock | null {
  const rng = createRng(seed);
  const fresh = shuffle(candidates.filter((word) => !usedWords.has(word.en.toLowerCase())), rng);
  const ranked = [...fresh].sort((a, b) => Number(b.isVerified) - Number(a.isVerified) || b.examCount - a.examCount);
  const words: IssueWord[] = [];
  for (const word of ranked) {
    if (words.some((picked) => picked.pl === word.pl || picked.en === word.en)) continue;
    words.push({ en: word.en, pl: word.pl, example: word.example });
    if (words.length === WORDS_PER_LEVEL) break;
  }
  if (words.length < WORDS_PER_LEVEL) return null;
  return { words, quiz: quizFor(words, rng) };
}

/** "Co znaczy X?" about one of the three words; the other two meanings are the wrong options. */
function quizFor(words: IssueWord[], rng: () => number): LevelBlock["quiz"] {
  const asked = words[Math.floor(rng() * words.length)];
  const options = shuffle(
    words.map((word) => word.pl),
    rng,
  );
  return { question: `Co znaczy „${asked.en}”?`, options, answerIndex: options.indexOf(asked.pl) };
}
