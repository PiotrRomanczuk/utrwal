export type UnitStatus = "new" | "lesson" | "practice" | "mastered" | "review";

/** One attempt as far as mastery cares: passed (with or without a spelling slip), day, format. */
export type AttemptFact = { isPassing: boolean; day: string; format: string };

export type UnitStats = { attempts: number; passRate: number; days: number; formats: number; recentPassRate: number };

export const MASTERY = { passRate: 0.8, minAttempts: 6, minDays: 2, minDayGapDays: 7, reviewBelow: 0.7, recent: 10 } as const;

function daySpan(days: string[]): number {
  if (days.length < 2) return 0;
  const sorted = [...days].sort();
  return (Date.parse(sorted.at(-1)!) - Date.parse(sorted[0])) / 86_400_000;
}

/** Attempts are ordered oldest first. */
export function unitStats(facts: AttemptFact[]): UnitStats & { span: number } {
  const passed = facts.filter((fact) => fact.isPassing).length;
  const recent = facts.slice(-MASTERY.recent);
  const days = [...new Set(facts.map((fact) => fact.day))];
  return {
    attempts: facts.length,
    passRate: facts.length ? passed / facts.length : 0,
    recentPassRate: recent.length ? recent.filter((fact) => fact.isPassing).length / recent.length : 0,
    days: days.length,
    span: daySpan(days),
    formats: new Set(facts.map((fact) => fact.format)).size,
  };
}

/**
 * Status shown in the book. The teacher sets "lesson"; practice moves it on by itself.
 * Mastered = ≥80% over ≥6 answers on 2+ days at least a week apart, in every format the unit offers (max 2 needed).
 */
export function effectiveStatus(stored: UnitStatus, stats: UnitStats & { span: number }, formatsOffered: number): UnitStatus {
  const formatsNeeded = Math.min(2, Math.max(1, formatsOffered));
  const isMastered =
    stats.attempts >= MASTERY.minAttempts &&
    stats.recentPassRate >= MASTERY.passRate &&
    stats.days >= MASTERY.minDays &&
    stats.span >= MASTERY.minDayGapDays &&
    stats.formats >= formatsNeeded;
  if (stored === "mastered" || stored === "review") {
    return stats.attempts >= 5 && stats.recentPassRate < MASTERY.reviewBelow ? "review" : stored;
  }
  if (isMastered) return "mastered";
  return stats.attempts > 0 ? "practice" : stored;
}

export function pct(rate: number): number {
  return Math.round(rate * 100);
}
