import "server-only";
import { cache } from "react";
import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { maturaAttempts, maturaItems, maturaProgress, maturaUnits } from "@/db/schema-matura";

const itemColumns = {
  id: maturaItems.id,
  unitId: maturaItems.unitId,
  format: maturaItems.format,
  sheet: maturaItems.sheet,
  task: maturaItems.task,
  number: maturaItems.number,
  stem: maturaItems.stem,
  sourceSentence: maturaItems.sourceSentence,
  keyword: maturaItems.keyword,
  words: maturaItems.words,
  plFragment: maturaItems.plFragment,
  accepted: maturaItems.accepted,
  rejected: maturaItems.rejected,
  rule: maturaItems.rule,
  wordLimit: maturaItems.wordLimit,
  nationalPct: maturaItems.nationalPct,
};

export type MaturaItemView = Awaited<ReturnType<typeof getUnitItems>>[number];
export type MaturaUnitRow = Awaited<ReturnType<typeof getMaturaUnits>>[number];
export type AttemptRow = Awaited<ReturnType<typeof getAttemptRows>>[number];

export const getMaturaUnits = cache(async () => db.select().from(maturaUnits).orderBy(asc(maturaUnits.position)));

export async function getMaturaUnit(unitId: string) {
  const [unit] = await db.select().from(maturaUnits).where(eq(maturaUnits.id, unitId));
  return unit ?? null;
}

export async function getUnitItems(unitId: string) {
  return db.select(itemColumns).from(maturaItems).where(eq(maturaItems.unitId, unitId)).orderBy(asc(maturaItems.position));
}

export async function getSheetItems(sheet: string, task: string) {
  return db
    .select(itemColumns)
    .from(maturaItems)
    .where(and(eq(maturaItems.sheet, sheet), eq(maturaItems.task, task)))
    .orderBy(asc(maturaItems.position));
}

/** Formats and item counts per unit, for "how many formats does this unit offer". */
export const getItemIndex = cache(async () =>
  db
    .select({ unitId: maturaItems.unitId, format: maturaItems.format, sheet: maturaItems.sheet, task: maturaItems.task, nationalPct: maturaItems.nationalPct })
    .from(maturaItems),
);

export async function getStoredStatuses(studentId: string) {
  return db.select({ unitId: maturaProgress.unitId, status: maturaProgress.status }).from(maturaProgress).where(eq(maturaProgress.studentId, studentId));
}

/** Every matura answer of a student, oldest first, with the item facts needed for stats. */
export async function getAttemptRows(studentId: string) {
  return db
    .select({
      itemId: maturaAttempts.itemId,
      answer: maturaAttempts.answer,
      verdict: maturaAttempts.verdict,
      mode: maturaAttempts.mode,
      createdAt: maturaAttempts.createdAt,
      unitId: maturaItems.unitId,
      format: maturaItems.format,
      nationalPct: maturaItems.nationalPct,
      rejected: maturaItems.rejected,
      number: maturaItems.number,
      sheet: maturaItems.sheet,
    })
    .from(maturaAttempts)
    .innerJoin(maturaItems, eq(maturaAttempts.itemId, maturaItems.id))
    .where(eq(maturaAttempts.studentId, studentId))
    .orderBy(asc(maturaAttempts.createdAt));
}

export async function getLatestSheetAttempts(studentId: string, itemIds: string[]) {
  if (!itemIds.length) return [];
  const rows = await db
    .select({ itemId: maturaAttempts.itemId, answer: maturaAttempts.answer, verdict: maturaAttempts.verdict })
    .from(maturaAttempts)
    .where(and(eq(maturaAttempts.studentId, studentId), eq(maturaAttempts.mode, "sheet")))
    .orderBy(desc(maturaAttempts.createdAt));
  return rows.filter((row) => itemIds.includes(row.itemId));
}
