export const MAX_BOX = 5;

// Days until an item in a given box comes back. Box 1 returns the next day.
const INTERVAL_DAYS = [0, 1, 2, 4, 7, 14];
const DAY_MS = 24 * 60 * 60 * 1000;

export function nextBox(box: number, isCorrect: boolean): number {
  if (!isCorrect) return 1;
  return Math.min(MAX_BOX, Math.max(1, box) + 1);
}

export function dueAfter(box: number, now: Date): Date {
  const clamped = Math.min(MAX_BOX, Math.max(1, box));
  return new Date(now.getTime() + INTERVAL_DAYS[clamped] * DAY_MS);
}

export type ProgressState = { box: number; dueAt: Date };

export type AnswerOutcome = { isCorrect: boolean; usedHint?: boolean };

/** Box and due date after an answer. A correct answer given with a hint is not "I know it": same box, back tomorrow. */
export function scheduleAfterAnswer(box: number, { isCorrect, usedHint = false }: AnswerOutcome, now: Date): ProgressState {
  if (isCorrect && usedHint) {
    return { box: Math.min(MAX_BOX, Math.max(1, box)), dueAt: dueAfter(1, now) };
  }
  const next = nextBox(box, isCorrect);
  return { box: next, dueAt: dueAfter(next, now) };
}

/** Items never practised count as due. */
export function isDue(progress: ProgressState | undefined, now: Date): boolean {
  if (!progress) return true;
  return progress.dueAt.getTime() <= now.getTime();
}
