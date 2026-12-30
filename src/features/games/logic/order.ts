import { shuffle, type Rng } from "@/lib/shuffle";
import type { Question } from "../types";

/** Two steps are a coin toss; nine is as far as the number keys go. */
export const ORDER_STEPS = { min: 3, max: 9 } as const;

export type OrderQuestion = {
  exerciseId: string;
  prompt: string;
  /** The steps in the right order. */
  steps: string[];
  /** What the student starts from: positions in `steps`, mixed up. */
  start: number[];
  explanation: string;
};

type OrderShape = { type: string } & Partial<Pick<Question, "answers">>;

export function isOrderable({ type, answers = [] }: OrderShape): boolean {
  return type === "order" && answers.length >= ORDER_STEPS.min && answers.length <= ORDER_STEPS.max;
}

/** Compared by text, so two steps that read the same may swap places. */
export function isInPlace(steps: readonly string[], order: readonly number[], position: number): boolean {
  return steps[order[position]] === steps[position];
}

export const isOrderCorrect = (steps: readonly string[], order: readonly number[]): boolean => order.every((_, position) => isInPlace(steps, order, position));

/** Mixed up for sure: a shuffle that happens to be right is turned by one. */
function mixUp(steps: readonly string[], rng: Rng): number[] {
  const order = shuffle(steps.map((_, index) => index), rng);
  return isOrderCorrect(steps, order) ? [...order.slice(1), order[0]] : order;
}

export function buildOrderRound(questions: readonly Question[], size: number, rng: Rng = Math.random): OrderQuestion[] {
  return shuffle(questions.filter(isOrderable), rng)
    .slice(0, size)
    .map(({ id, prompt, answers, explanation }) => ({ exerciseId: id, prompt, steps: answers, start: mixUp(answers, rng), explanation }));
}

/** Takes the entry out of `from` and puts it in at `to`; the ones between move by one. */
export function moveTo<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
}

/** One line for the summary and the saved answer: "1. … 2. …". */
export const numbered = (steps: readonly string[]): string => steps.map((step, index) => `${index + 1}. ${step}`).join(" ");
