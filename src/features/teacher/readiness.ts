import { failedCheckSummaries, isLessonReady, type PrepStatus } from "@/features/lessons/prep-report";
import { daysUntil } from "@/lib/dates";

/** A lesson this close (in days) must already be ready; further out the nightly run still has time. */
export const READY_AHEAD_DAYS = 5;

export type UpcomingLesson = {
  id: string;
  title: string;
  isPublished: boolean;
  prepStatus: PrepStatus;
  prepReport: unknown;
  hasPlan: boolean;
  exercises: number;
  items: number;
};

export type Readiness =
  | { tone: "ready"; lesson: UpcomingLesson }
  | { tone: "pending"; lesson: UpcomingLesson | null; label: string; reasons: string[] }
  | { tone: "alarm"; lesson: UpcomingLesson | null; label: string; reasons: string[] };

function problems(lesson: UpcomingLesson | null): string[] {
  if (!lesson) return ["brak szkicu na ten dzień"];
  const failed = failedCheckSummaries(lesson.prepReport);
  if (failed.length) return failed;
  if (lesson.prepStatus === "failed") return ["przygotowanie nie powiodło się (brak raportu)"];
  return ["szkic bez raportu A–D (nie przeszedł nocnego przygotowania)"];
}

/** Green when ready; amber while it is being made or there is still time; red when the lesson is close and not ready. */
export function lessonReadiness(date: string, lesson: UpcomingLesson | null, now: Date = new Date()): Readiness {
  if (lesson && isLessonReady(lesson)) return { tone: "ready", lesson };
  if (lesson?.prepStatus === "generating") return { tone: "pending", lesson, label: "Przygotowuje się", reasons: [] };
  const reasons = problems(lesson);
  if (daysUntil(date, now) > READY_AHEAD_DAYS) {
    const label = lesson?.prepStatus === "failed" ? "Ponowi się w nocy" : "Przygotuje się w nocy";
    return { tone: "pending", lesson, label, reasons: lesson ? reasons : [] };
  }
  return { tone: "alarm", lesson, label: lesson ? "Lekcja niegotowa" : "Brak lekcji", reasons };
}
