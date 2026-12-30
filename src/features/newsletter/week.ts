import { addDays, todayIso } from "@/lib/dates";

const TIME_ZONE = "Europe/Warsaw";
/** Issues go out on Sunday at 18:00 Polish time: the moment people plan their week. */
export const SEND_DAY_OFFSET = 6;
export const SEND_HOUR = 18;

/** Monday of the week `now` falls in, as YYYY-MM-DD in Polish time. */
export function weekOf(now: Date = new Date()): string {
  const today = todayIso(now);
  const weekday = new Date(`${today}T12:00:00Z`).getUTCDay(); // 0 = Sunday
  return addDays(today, -((weekday + 6) % 7));
}

/** "+01:00" / "+02:00": Warsaw's offset on that day (changes with daylight saving time). */
function warsawOffset(isoDate: string, hour: number): string {
  const probe = new Date(`${isoDate}T${String(hour).padStart(2, "0")}:00:00Z`);
  const name = new Intl.DateTimeFormat("en-US", { timeZone: TIME_ZONE, timeZoneName: "longOffset" })
    .formatToParts(probe)
    .find((part) => part.type === "timeZoneName")?.value;
  return name?.replace("GMT", "") || "+00:00";
}

/** Sunday 18:00 Polish time of the given week, as an instant. */
export function sendTimeFor(week: string): Date {
  const sunday = addDays(week, SEND_DAY_OFFSET);
  return new Date(`${sunday}T${String(SEND_HOUR).padStart(2, "0")}:00:00${warsawOffset(sunday, SEND_HOUR)}`);
}
