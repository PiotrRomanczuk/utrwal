import { daysUntil, formatDayMonth, weekdayShort } from "@/lib/dates";
import { READY_AHEAD_DAYS } from "./readiness";

export const QUIET_DAYS = 7;

export type StudentOverview = {
  id: string;
  firstName: string;
  grade: string;
  /** Short level line, e.g. "B2 · pisanie B1"; empty when not set. */
  levels: string;
  lastActivity: Date | null;
  answers7d: number;
  correct7d: number;
  minutes7d: number;
  homeworkDone: number;
  homeworkTotal: number;
  /** Effective next lesson: a manual date still ahead, otherwise the regular weekday (upcomingLessonDate). */
  nextLessonDate: string | null;
  /** A lesson for nextLessonDate passed checks A–D (features/lessons/prep-report.ts). */
  isNextLessonReady: boolean;
  hasPublishedLesson: boolean;
};

/** "brak gotowej lekcji na śr 28.10" when the next lesson is close and nothing ready is waiting for it. */
function readinessReason(student: StudentOverview, now: Date): string | null {
  if (!student.nextLessonDate || student.isNextLessonReady) return null;
  const days = daysUntil(student.nextLessonDate, now);
  if (days < 0 || days > READY_AHEAD_DAYS) return null;
  return `brak gotowej lekcji na ${weekdayShort(student.nextLessonDate)} ${formatDayMonth(student.nextLessonDate)}`;
}

/** Why the teacher should look at this student before the next lesson; empty = all fine. */
export function attentionReasons(student: StudentOverview, now: Date = new Date()): string[] {
  const notReady = readinessReason(student, now);
  // Practice and homework only mean something once a lesson is published; readiness matters from day one.
  if (!student.hasPublishedLesson) return notReady ? [notReady] : [];
  const reasons: string[] = notReady ? [notReady] : [];
  const quietMs = QUIET_DAYS * 24 * 60 * 60 * 1000;
  if (!student.lastActivity) reasons.push("jeszcze nie ćwiczył(a)");
  else if (now.getTime() - student.lastActivity.getTime() >= quietMs) reasons.push(`brak ćwiczeń od ${QUIET_DAYS}+ dni`);
  const openHomework = student.homeworkTotal - student.homeworkDone;
  if (openHomework > 0 && student.nextLessonDate) {
    const days = daysUntil(student.nextLessonDate, now);
    if (days >= 0 && days <= 1) reasons.push(`lekcja ${days === 0 ? "dziś" : "jutro"}, praca domowa: ${student.homeworkDone}/${student.homeworkTotal}`);
  }
  return reasons;
}

/** Students who need attention first, then by name. */
export function sortByAttention(students: StudentOverview[], now: Date = new Date()): Array<StudentOverview & { reasons: string[] }> {
  return students
    .map((student) => ({ ...student, reasons: attentionReasons(student, now) }))
    .sort((a, b) => Number(b.reasons.length > 0) - Number(a.reasons.length > 0) || a.firstName.localeCompare(b.firstName, "pl"));
}
