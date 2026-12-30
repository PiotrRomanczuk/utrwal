import { normalizeAnswer } from "@/lib/answers";
import type { RejectedAnswer } from "@/db/schema-matura";
import { passes } from "./book";
import { pct } from "./status";

type Attempt = {
  verdict: string;
  answer: string;
  unitId: string;
  format: string;
  nationalPct: number | null;
  rejected: RejectedAnswer[];
  number: string | null;
  sheet: string | null;
};

export type HeatCell = { own: number; ownStandard: number; national: number | null; attempts: number };
export type ErrorRow = { reason: string; example: string; count: number; unitId: string };

export const FORMAT_LABELS: Record<string, string> = {
  transform: "Transformacje",
  wordform: "Słowotwórstwo",
  gramm: "Gramatykalizacja",
  translate: "Tłumaczenie",
  mc_text: "Wybór w tekście",
  open_cloze: "Luki bez wyrazu",
  lexset: "Set leksykalny",
};

const key = (unitId: string, format: string) => `${unitId}|${format}`;

/** Unit × format cells: own pass rate (with and without the dyslexia rule) next to the national average. */
export function heatmap(attempts: Attempt[]): Map<string, HeatCell> {
  const groups = new Map<string, Attempt[]>();
  for (const attempt of attempts) {
    const k = key(attempt.unitId, attempt.format);
    groups.set(k, [...(groups.get(k) ?? []), attempt]);
  }
  const cells = new Map<string, HeatCell>();
  for (const [k, group] of groups) {
    const national = group.filter((attempt) => attempt.nationalPct !== null);
    cells.set(k, {
      own: pct(group.filter((attempt) => passes(attempt.verdict)).length / group.length),
      ownStandard: pct(group.filter((attempt) => passes(attempt.verdict, false)).length / group.length),
      national: national.length ? Math.round(national.reduce((sum, attempt) => sum + (attempt.nationalPct ?? 0), 0) / national.length) : null,
      attempts: group.length,
    });
  }
  return cells;
}

export const cellKey = key;

/** Wrong answers grouped by the CKE reason they match, most frequent first. */
export function topErrors(attempts: Attempt[], limit = 6): ErrorRow[] {
  const rows = new Map<string, ErrorRow>();
  for (const attempt of attempts) {
    if (passes(attempt.verdict)) continue;
    const given = normalizeAnswer(attempt.answer);
    const match = attempt.rejected.find((entry) => normalizeAnswer(entry.answer) === given);
    const reason = attempt.verdict === "over" ? "Przekroczony limit wyrazów" : (match?.reason ?? `Inny błąd w ${attempt.sheet ?? ""} ${attempt.number ?? ""}`.trim());
    const row = rows.get(reason) ?? { reason, example: attempt.answer, count: 0, unitId: attempt.unitId };
    row.count += 1;
    rows.set(reason, row);
  }
  return [...rows.values()].sort((a, b) => b.count - a.count).slice(0, limit);
}
