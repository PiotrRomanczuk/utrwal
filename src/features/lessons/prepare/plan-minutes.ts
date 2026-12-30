/**
 * Stages of a teacher plan (planMd) with their minutes. Two accepted shapes:
 * headings `## 0–5 · Rozgrzewka` (range in minutes), or a markdown table with a column whose header
 * says "min"/"czas" (`5`, `5 min` or `0–5`); without such a column the first range cell counts.
 */
export type PlanStage = { label: string; minutes: number };

const RANGE = /^(\d{1,3})\s*[–—-]\s*(\d{1,3})\s*(?:min\.?|minut)?$/i;
const NUMBER = /^(\d{1,3})\s*(?:min\.?|minut)?$/i;
const HEADING = /^#{2,4}\s*(\d{1,3})\s*[–—-]\s*(\d{1,3})\s*(?:min\.?|minut)?\s*[·:|.–—-]?\s*(.*)$/i;

function minutesOf(cell: string, allowPlainNumber: boolean): number | null {
  const range = cell.match(RANGE);
  if (range) return Number(range[2]) - Number(range[1]);
  const number = allowPlainNumber ? cell.match(NUMBER) : null;
  return number ? Number(number[1]) : null;
}

function headingStages(lines: readonly string[]): PlanStage[] {
  return lines.flatMap((line) => {
    const match = line.trim().match(HEADING);
    return match ? [{ label: match[3].trim(), minutes: Number(match[2]) - Number(match[1]) }] : [];
  });
}

const cellsOf = (line: string) => line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((cell) => cell.trim());
const isSeparator = (line: string) => /^\|?[\s:|-]+\|?$/.test(line.trim()) && line.includes("-");

function tableStages(lines: readonly string[]): PlanStage[] {
  const rows = lines.filter((line) => line.trim().startsWith("|"));
  if (rows.length < 2) return [];
  const header = cellsOf(rows[0]);
  const column = header.findIndex((cell) => /min|czas/i.test(cell));
  return rows.slice(1).flatMap((row) => {
    if (isSeparator(row)) return [];
    const cells = cellsOf(row);
    const label = cells.find((cell, index) => index !== column && cell && minutesOf(cell, false) === null) ?? "";
    if (column >= 0) {
      const minutes = minutesOf(cells[column] ?? "", true);
      return minutes === null ? [] : [{ label, minutes }];
    }
    const minutes = cells.map((cell) => minutesOf(cell, false)).find((value) => value !== null);
    return minutes === undefined || minutes === null ? [] : [{ label, minutes }];
  });
}

export function parsePlanStages(planMd: string): { stages: PlanStage[]; total: number } {
  const lines = planMd.split(/\r?\n/);
  const fromHeadings = headingStages(lines);
  const stages = fromHeadings.length ? fromHeadings : tableStages(lines);
  return { stages, total: stages.reduce((sum, stage) => sum + stage.minutes, 0) };
}
