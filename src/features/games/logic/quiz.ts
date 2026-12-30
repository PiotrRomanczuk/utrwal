import { sample, shuffle, type Rng } from "@/lib/shuffle";
import type { Card } from "../types";

export type QuizDirection = "front-back" | "back-front";

export type QuizQuestion = {
  itemId: string;
  direction: QuizDirection;
  prompt: string;
  /** Small print of the card, only when its front is the prompt. */
  note: string | null;
  options: string[];
  correct: string;
  /** Every wrong option with the other side of its card, shown after the answer so distractors get explained. */
  glossary: Array<{ option: string; meaning: string }>;
};

export const QUIZ_OPTIONS = 4;

function sideOf(card: Card, direction: QuizDirection, isPrompt: boolean): string {
  const showsFront = (direction === "front-back") === isPrompt;
  return showsFront ? card.front : card.back;
}

/** One question per card, with distractors drawn from the other cards' answers. */
export function buildQuizRound(cards: readonly Card[], size: number, rng: Rng = Math.random): QuizQuestion[] {
  if (cards.length < QUIZ_OPTIONS) return [];
  return sample(cards, size, rng).map((card) => {
    const direction: QuizDirection = rng() < 0.5 ? "front-back" : "back-front";
    const correct = sideOf(card, direction, false);
    const answersOf = (pool: readonly Card[]) =>
      [...new Set(pool.map((other) => sideOf(other, direction, false)))].filter((answer) => answer !== correct);
    // Distractors from the same group (lesson) and kind first, then the same kind, then anything:
    // a word is never padded with idioms, and today's words compete with today's words.
    const sameKind = cards.filter((other) => other.kind === card.kind);
    const sameGroup = card.group ? sameKind.filter((other) => other.group === card.group) : [];
    const distractors: string[] = [];
    for (const pool of [sameGroup, sameKind, cards]) {
      const fresh = answersOf(pool).filter((answer) => !distractors.includes(answer));
      distractors.push(...sample(fresh, QUIZ_OPTIONS - 1 - distractors.length, rng));
      if (distractors.length === QUIZ_OPTIONS - 1) break;
    }
    const options = shuffle([correct, ...distractors], rng);
    const glossary = options
      .filter((option) => option !== correct)
      .map((option) => {
        const source = cards.find((other) => sideOf(other, direction, false) === option);
        return { option, meaning: source ? sideOf(source, direction, true) : "" };
      });
    return {
      itemId: card.id,
      direction,
      prompt: sideOf(card, direction, true),
      note: direction === "front-back" ? card.note : null,
      options,
      correct,
      glossary,
    };
  });
}
