const ZONE = "Europe/Warsaw";
export const DEFAULT_HOUR = 18;

/** Minutes Warsaw is ahead of UTC at that instant (60 in winter, 120 in summer). */
function warsawOffsetMinutes(at: Date): number {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { timeZone: ZONE, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
      .formatToParts(at)
      .map((part) => [part.type, part.value]),
  );
  const asUtc = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), Number(parts.hour), Number(parts.minute));
  return Math.round((asUtc - at.getTime()) / 60000);
}

/** "2026-10-12T18:00" read as Warsaw wall-clock time. */
export function fromWarsawLocal(local: string): Date {
  const naive = new Date(`${local}:00Z`);
  const guess = new Date(naive.getTime() - warsawOffsetMinutes(naive) * 60000);
  // Second pass fixes the hour around DST changes.
  return new Date(naive.getTime() - warsawOffsetMinutes(guess) * 60000);
}

/** The value for <input type="datetime-local"> in Warsaw time. */
export function toWarsawLocal(at: Date): string {
  return new Date(at.getTime() + warsawOffsetMinutes(at) * 60000).toISOString().slice(0, 16);
}

/** First day from tomorrow (Warsaw) without a scheduled post, at DEFAULT_HOUR: one post a day at most. */
export function nextFreeSlot(scheduled: readonly Date[], now: Date = new Date()): Date {
  const taken = new Set(scheduled.map((at) => toWarsawLocal(at).slice(0, 10)));
  const today = toWarsawLocal(now).slice(0, 10);
  for (let offset = 1; offset < 400; offset++) {
    const day = new Date(Date.parse(`${today}T12:00:00Z`) + offset * 86400000).toISOString().slice(0, 10);
    if (!taken.has(day)) return fromWarsawLocal(`${day}T${String(DEFAULT_HOUR).padStart(2, "0")}:00`);
  }
  throw new Error("Brak wolnego terminu");
}
