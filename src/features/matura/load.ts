import "server-only";
import { getAttemptRows, getItemIndex, getMaturaUnits, getStoredStatuses } from "@/db/queries/matura";
import { buildBook, languageScore } from "./book";
import { FORMAT_LABELS } from "./diagnosis";
import { sheetLabel } from "./labels";
import type { UnitStatus } from "./status";

const TASK_FORMATS = new Set(["mc_text", "wordform", "open_cloze", "transform", "gramm", "translate", "lexset"]);

/** Everything the book, the unit page and the teacher's diagnosis need for one student. */
export async function loadBook(studentId: string) {
  const [units, stored, attempts, index] = await Promise.all([
    getMaturaUnits(),
    getStoredStatuses(studentId),
    getAttemptRows(studentId),
    getItemIndex(),
  ]);
  const statusMap = new Map(stored.map((row) => [row.unitId, row.status as UnitStatus]));
  const book = buildBook(units, statusMap, attempts, index);

  const sheetGroups = new Map<string, { sheet: string; task: string; count: number; format: string }>();
  for (const row of index) {
    if (!row.sheet || !row.task || !TASK_FORMATS.has(row.format)) continue;
    const key = `${row.sheet}|${row.task}`;
    const group = sheetGroups.get(key) ?? { sheet: row.sheet, task: row.task, count: 0, format: row.format };
    group.count += 1;
    sheetGroups.set(key, group);
  }
  const sheets = [...sheetGroups.values()]
    .sort((a, b) => b.sheet.localeCompare(a.sheet) || a.task.localeCompare(b.task))
    .map((group) => ({ ...group, label: `${sheetLabel(group.sheet)} · zad. ${group.task} (${FORMAT_LABELS[group.format].toLowerCase()})` }));

  return { units, book, attempts, index, sheets, score: languageScore(attempts) };
}
