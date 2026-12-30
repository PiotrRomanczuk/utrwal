import { effectiveStatus, pct, unitStats, type UnitStatus } from "./status";

export type Track = "G" | "S" | "R" | "P";
type Unit = { id: string; track: Track; title: string; summary: string };
type Attempt = { verdict: string; createdAt: Date; unitId: string; format: string; nationalPct: number | null };
type IndexRow = { unitId: string; format: string };

export type BookUnit = Unit & { status: UnitStatus; passPct: number | null; attempts: number; itemCount: number };

export const TRACKS: Record<Track, string> = {
  G: "Gramatyka",
  S: "Słowotwórstwo i słownictwo",
  R: "Czytanie i słuchanie",
  P: "Pisanie",
};

/** "spelling" passes only for a dyslexic student; otherwise the checker never returns it. */
export const passes = (verdict: string, withAccommodation = true) => verdict === "ok" || (withAccommodation && verdict === "spelling");

const dayOf = (date: Date) => date.toISOString().slice(0, 10);

export function buildBook(units: Unit[], stored: Map<string, UnitStatus>, attempts: Attempt[], index: IndexRow[]): BookUnit[] {
  return units.map((unit) => {
    const own = attempts.filter((attempt) => attempt.unitId === unit.id);
    const facts = own.map((attempt) => ({ isPassing: passes(attempt.verdict), day: dayOf(attempt.createdAt), format: attempt.format }));
    const stats = unitStats(facts);
    const unitIndex = index.filter((row) => row.unitId === unit.id);
    const formatsOffered = new Set(unitIndex.map((row) => row.format)).size;
    return {
      ...unit,
      status: effectiveStatus(stored.get(unit.id) ?? "new", stats, formatsOffered),
      passPct: stats.attempts ? pct(stats.passRate) : null,
      attempts: stats.attempts,
      itemCount: unitIndex.length,
    };
  });
}

/** Language-means score (G + S) against the national average of the same items. */
export function languageScore(attempts: Attempt[]) {
  const relevant = attempts.filter((attempt) => attempt.unitId.startsWith("G") || attempt.unitId.startsWith("S"));
  const withNational = relevant.filter((attempt) => attempt.nationalPct !== null);
  if (!relevant.length) return null;
  return {
    own: pct(relevant.filter((attempt) => passes(attempt.verdict)).length / relevant.length),
    national: withNational.length ? Math.round(withNational.reduce((sum, attempt) => sum + (attempt.nationalPct ?? 0), 0) / withNational.length) : null,
    attempts: relevant.length,
  };
}

/** The unit to work on: first one the teacher put on a lesson, else the weakest practised one. */
export function focusUnit(book: BookUnit[]): BookUnit | null {
  const onLesson = book.find((unit) => unit.status === "lesson");
  if (onLesson) return onLesson;
  const weak = book.filter((unit) => unit.status === "practice" || unit.status === "review").sort((a, b) => (a.passPct ?? 0) - (b.passPct ?? 0));
  return weak[0] ?? book.find((unit) => unit.status === "new" && unit.itemCount > 0) ?? null;
}
