const TIME_ZONE = "Europe/Warsaw";
const DAY_MS = 24 * 60 * 60 * 1000;

/** Lesson dates are stored as plain YYYY-MM-DD strings; noon UTC keeps them on the same day everywhere. */
function toDate(isoDate: string): Date {
  return new Date(`${isoDate}T12:00:00Z`);
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function todayIso(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: TIME_ZONE }).format(now);
}

/** "30.09" */
export function formatDayMonth(isoDate: string): string {
  const [, month, day] = isoDate.split("-");
  return `${day}.${month}`;
}

/** "30.09.2026" */
export function formatFullDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-");
  return `${day}.${month}.${year}`;
}

/** "Środa" */
export function weekdayLong(isoDate: string): string {
  const name = new Intl.DateTimeFormat("pl-PL", { weekday: "long", timeZone: "UTC" }).format(toDate(isoDate));
  return capitalize(name);
}

/** "śr" */
export function weekdayShort(isoDate: string): string {
  return new Intl.DateTimeFormat("pl-PL", { weekday: "short", timeZone: "UTC" })
    .format(toDate(isoDate))
    .replace(".", "");
}

/** "Środa, 30 września" */
export function formatLongDate(isoDate: string): string {
  const text = new Intl.DateTimeFormat("pl-PL", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(toDate(isoDate));
  return capitalize(text);
}

export function daysUntil(isoDate: string, now: Date = new Date()): number {
  return Math.round((toDate(isoDate).getTime() - toDate(todayIso(now)).getTime()) / DAY_MS);
}

export function daysUntilLabel(isoDate: string, now: Date = new Date()): string {
  const days = daysUntil(isoDate, now);
  if (days < 0) return "minęło";
  if (days === 0) return "dziś";
  if (days === 1) return "jutro";
  return `za ${days} dni`;
}

/** "dziś, 17:42" / "30.09, 17:42" */
export function formatActivity(date: Date, now: Date = new Date()): string {
  const time = new Intl.DateTimeFormat("pl-PL", { hour: "2-digit", minute: "2-digit", timeZone: TIME_ZONE }).format(date);
  const day = todayIso(date);
  return day === todayIso(now) ? `dziś, ${time}` : `${formatDayMonth(day)}, ${time}`;
}

/** addDays("2026-10-09", -6) → "2026-10-03" */
export function addDays(isoDate: string, days: number): string {
  return new Date(toDate(isoDate).getTime() + days * DAY_MS).toISOString().slice(0, 10);
}
