import { isVerbFormCorrect } from "@/lib/answers";
import { sample, shuffle, type Rng } from "@/lib/shuffle";
import type { EnglishItem } from "../subjects/english";

export type VerbQuestion = { itemId: string; base: string; pl: string; past: string; pastParticiple: string };

export function buildVerbRound(items: readonly EnglishItem[], size: number, rng: Rng = Math.random): VerbQuestion[] {
  const verbs = items.flatMap((item): VerbQuestion[] =>
    item.kind === "irregular_verb" && item.past && item.pastParticiple
      ? [{ itemId: item.id, base: item.en, pl: item.pl, past: item.past, pastParticiple: item.pastParticiple }]
      : [],
  );
  return sample(verbs, size, rng);
}

/** The student's own verbs always make the round; the shared deck only fills the remaining places. */
export function buildVerbRoundPreferring(
  own: readonly EnglishItem[],
  shared: readonly EnglishItem[],
  size: number,
  rng: Rng = Math.random,
): VerbQuestion[] {
  const mine = buildVerbRound(own, size, rng);
  const known = new Set(mine.map((question) => question.base));
  const filler = buildVerbRound(shared.filter((item) => !known.has(item.en)), size - mine.length, rng);
  return shuffle([...mine, ...filler], rng);
}

export function checkVerb(question: VerbQuestion, past: string, pastParticiple: string) {
  const isPastCorrect = isVerbFormCorrect(past, question.past);
  const isParticipleCorrect = isVerbFormCorrect(pastParticiple, question.pastParticiple);
  return { isPastCorrect, isParticipleCorrect, isCorrect: isPastCorrect && isParticipleCorrect };
}

/**
 * A round on one lesson holds only that lesson's verbs (as many as it has, up to `size`); the shared deck
 * fills the round only when practising across all lessons or when the lesson has no verbs of its own.
 */
export function buildScopedVerbRound(
  own: readonly EnglishItem[],
  shared: readonly EnglishItem[],
  size: number,
  { hasLesson, rng = Math.random }: { hasLesson: boolean; rng?: Rng },
): VerbQuestion[] {
  if (hasLesson) {
    const mine = buildVerbRound(own, size, rng);
    if (mine.length > 0) return shuffle(mine, rng);
  }
  return buildVerbRoundPreferring(own, shared, size, rng);
}
