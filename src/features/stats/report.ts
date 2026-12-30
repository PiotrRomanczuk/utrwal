import type { StatRow } from "@/db/queries/stats";

export const FUNNEL = ["campaign_visit", "test_start", "test_finish", "subscribe"] as const;
type FunnelEvent = (typeof FUNNEL)[number];

export type FunnelRow = { source: string } & Record<FunnelEvent, number>;
export type StatsReport = { funnel: FunnelRow[]; total: FunnelRow; levels: { level: string; count: number }[]; shares: { detail: string; count: number }[] };

export const NO_CAMPAIGN = "bez kampanii";
const LEVEL_ORDER = ["start", "A1", "A2", "B1", "B2", "C1"];

const emptyRow = (source: string): FunnelRow => ({ source, campaign_visit: 0, test_start: 0, test_finish: 0, subscribe: 0 });
const isFunnel = (event: string): event is FunnelEvent => (FUNNEL as readonly string[]).includes(event);

function sumBy(rows: StatRow[], event: string): { detail: string; count: number }[] {
  const totals = new Map<string, number>();
  for (const row of rows.filter((entry) => entry.event === event)) totals.set(row.detail, (totals.get(row.detail) ?? 0) + row.count);
  return [...totals].map(([detail, count]) => ({ detail, count }));
}

/** Turns summed counters into a funnel per campaign source, the level spread and the share counts. */
export function buildReport(rows: StatRow[]): StatsReport {
  const bySource = new Map<string, FunnelRow>();
  const total = emptyRow("razem");
  for (const row of rows) {
    if (!isFunnel(row.event)) continue;
    const source = row.utmSource || NO_CAMPAIGN;
    const entry = bySource.get(source) ?? emptyRow(source);
    entry[row.event] += row.count;
    total[row.event] += row.count;
    bySource.set(source, entry);
  }
  const funnel = [...bySource.values()].sort((a, b) => b.test_start - a.test_start || b.campaign_visit - a.campaign_visit);
  const levels = sumBy(rows, "test_finish")
    .map(({ detail, count }) => ({ level: detail, count }))
    .sort((a, b) => LEVEL_ORDER.indexOf(a.level) - LEVEL_ORDER.indexOf(b.level));
  return { funnel, total, levels, shares: sumBy(rows, "share").sort((a, b) => b.count - a.count) };
}

/** "38%" of a step against the one before it; "—" when there is nothing to compare. */
export function rate(part: number, whole: number): string {
  return whole > 0 ? `${Math.round((part / whole) * 100)}%` : "—";
}
