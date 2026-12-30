import { stageOf, type Question } from "./bank";
import { PLACEMENT_LEVELS, type PlacementLevel } from "./levels";

/** A level is passed with 2 of its 3 questions right; the climb stops at the first level that is not. */
export const PASS_MARK = 2;

export type PlacementAnswer = { id: string; answer: string };
export type Mistake = { prompt: string; given: string; correct: string };

/** `level` null = not even A1 passed: a beginner. */
export type PlacementResult = { level: PlacementLevel | null; correct: number; answered: number; mistakes: Mistake[] };

export function isStagePassed(correct: number): boolean {
  return correct >= PASS_MARK;
}

export function isRight(entry: Question, answer: string): boolean {
  return entry.answer === answer;
}

/**
 * Regrades the whole climb from the answers alone, so the browser cannot claim a level:
 * levels in order, each needs all of its questions answered, the first failed level ends it.
 */
export function gradePlacement(answers: readonly PlacementAnswer[]): PlacementResult {
  const given = new Map(answers.map(({ id, answer }) => [id, answer]));
  const result: PlacementResult = { level: null, correct: 0, answered: 0, mistakes: [] };
  for (const lvl of PLACEMENT_LEVELS) {
    const stage = stageOf(lvl);
    if (!stage.every((entry) => given.has(entry.id))) break;
    let correct = 0;
    for (const entry of stage) {
      const answer = given.get(entry.id) ?? "";
      if (isRight(entry, answer)) correct += 1;
      else result.mistakes.push({ prompt: entry.prompt, given: answer, correct: entry.answer });
    }
    result.correct += correct;
    result.answered += stage.length;
    if (!isStagePassed(correct)) break;
    result.level = lvl;
  }
  return result;
}
