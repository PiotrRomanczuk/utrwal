const DAY_MS = 24 * 60 * 60 * 1000;

function dayNumber(isoDate: string): number {
  return Math.round(new Date(`${isoDate}T12:00:00Z`).getTime() / DAY_MS);
}

/**
 * Days in a row with practice, counted back from today. A streak that ended yesterday still
 * counts (today is not over yet); a gap of one full day breaks it.
 */
export function streakLength(practiceDays: readonly string[], today: string): number {
  const days = new Set(practiceDays.map(dayNumber));
  let cursor = dayNumber(today);
  if (!days.has(cursor)) cursor -= 1;
  let length = 0;
  while (days.has(cursor)) {
    length += 1;
    cursor -= 1;
  }
  return length;
}
