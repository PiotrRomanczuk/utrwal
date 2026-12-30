export const PROGRESS_DAYS = 14;

/** Answers of one day; `date` is YYYY-MM-DD in Warsaw. */
export type DayAnswers = { date: string; good: number; review: number };

/** `days` dates ending with `today`, oldest first. */
export function lastDays(today: string, days: number = PROGRESS_DAYS): string[] {
  const end = new Date(`${today}T12:00:00Z`).getTime();
  return Array.from({ length: days }, (_, index) => new Date(end - (days - 1 - index) * 24 * 60 * 60 * 1000).toISOString().slice(0, 10));
}

/** One entry per day, so a day without practice shows as a gap instead of disappearing from the axis. */
export function fillDays(rows: readonly DayAnswers[], today: string): DayAnswers[] {
  const byDate = new Map(rows.map((row) => [row.date, row]));
  return lastDays(today).map((date) => byDate.get(date) ?? { date, good: 0, review: 0 });
}
