import { addDays } from "./dates";

/** A lesson still counts as "today" until it ends. */
export const LESSON_MINUTES = 60;
const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/;

type LocalNow = { isoDate: string; minutes: number };

function localNow(now: Date, timeZone: string): LocalNow {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "00";
  return { isoDate: `${get("year")}-${get("month")}-${get("day")}`, minutes: Number(get("hour")) * 60 + Number(get("minute")) };
}

/** "18:30" → 1110; null for anything that is not HH:MM. */
export function parseLessonTime(value: string | null | undefined): number | null {
  const match = value ? TIME.exec(value) : null;
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

/** 0 = Sunday … 6 = Saturday, like Date#getUTCDay. */
export function weekdayOf(isoDate: string): number {
  return new Date(`${isoDate}T12:00:00Z`).getUTCDay();
}

/**
 * Next regular lesson day (YYYY-MM-DD) in `timeZone`: today when today is the lesson day and the
 * lesson has not ended yet (without a time, the whole day counts), otherwise the next such weekday.
 */
export function nextLessonDate(weekday: number, now: Date = new Date(), timeZone = "Europe/Warsaw", lessonTime: string | null = null): string {
  if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) throw new RangeError(`weekday must be 0–6, got ${weekday}`);
  const today = localNow(now, timeZone);
  const ahead = (weekday - weekdayOf(today.isoDate) + 7) % 7;
  if (ahead > 0) return addDays(today.isoDate, ahead);
  const start = parseLessonTime(lessonTime);
  const hasEnded = start !== null && today.minutes >= start + LESSON_MINUTES;
  return hasEnded ? addDays(today.isoDate, 7) : today.isoDate;
}

type Schedule = { nextLessonDate: string | null; lessonWeekday: number | null; lessonTime: string | null };

/**
 * The date the panel prepares for: a manually set "Następna lekcja" that is still ahead wins
 * (a moved lesson), otherwise the regular weekday; null when neither is set.
 */
export function upcomingLessonDate(student: Schedule, now: Date = new Date()): string | null {
  const today = localNow(now, "Europe/Warsaw").isoDate;
  if (student.nextLessonDate && student.nextLessonDate >= today) return student.nextLessonDate;
  if (student.lessonWeekday === null) return null;
  return nextLessonDate(student.lessonWeekday, now, "Europe/Warsaw", student.lessonTime);
}
