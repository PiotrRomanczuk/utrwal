import { lastDays, type DayAnswers } from "./days";

export type RangeDays = 7 | 14;
export type RangeSummary = { good: number; total: number; activeDays: number; /** Answers per day with practice. */ average: number; percent: number };

export const dayTotal = (day: DayAnswers) => day.good + day.review;

export function summarize(days: readonly DayAnswers[]): RangeSummary {
  const good = days.reduce((sum, day) => sum + day.good, 0);
  const total = days.reduce((sum, day) => sum + dayTotal(day), 0);
  const activeDays = days.filter((day) => dayTotal(day) > 0).length;
  return { good, total, activeDays, average: activeDays ? Math.round(total / activeDays) : 0, percent: total ? Math.round((good / total) * 100) : 0 };
}

const SHORT_WEEKDAYS = ["nd", "pn", "wt", "śr", "cz", "pt", "so"];

/** Two letters, so fourteen of them fit side by side on a phone. */
export const weekdayTick = (isoDate: string) => SHORT_WEEKDAYS[new Date(`${isoDate}T12:00:00Z`).getUTCDay()];

const SHORT_MONTHS = ["sty", "lut", "mar", "kwi", "maj", "cze", "lip", "sie", "wrz", "paź", "lis", "gru"];

/** "24–30 gru 2026". Written by hand: Safari's Intl prints the range differently than the server, which broke hydration. */
export function formatRange(days: readonly DayAnswers[]): string {
  const [from, to] = [days[0].date, days[days.length - 1].date].map((date) => date.split("-").map(Number));
  const written = ([year, month, day]: number[]) => `${day} ${SHORT_MONTHS[month - 1]} ${year}`;
  if (from[0] !== to[0]) return `${written(from)} – ${written(to)}`;
  if (from[1] !== to[1]) return `${from[2]} ${SHORT_MONTHS[from[1] - 1]} – ${written(to)}`;
  return from[2] === to[2] ? written(to) : `${from[2]}–${written(to)}`;
}

/** The shorter range opens first, unless it is empty and the longer one is not. */
export function firstRange(days: readonly DayAnswers[]): RangeDays {
  const week = new Set(lastDays(days[days.length - 1].date, 7));
  return days.some((day) => week.has(day.date) && dayTotal(day) > 0) ? 7 : 14;
}
