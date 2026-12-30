import "server-only";
import { eq, sql } from "drizzle-orm";
import { db, type Db } from "@/db/client";
import { studentLevels } from "@/db/schema-levels";
import type { SkillLevel } from "@/features/levels/levels";

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

export async function getStudentLevels(studentId: string): Promise<SkillLevel[]> {
  return db.select({ skill: studentLevels.skill, level: studentLevels.level }).from(studentLevels).where(eq(studentLevels.studentId, studentId));
}

/** Every student's levels in one query, for lists. */
export async function getLevelsByStudent(): Promise<Map<string, SkillLevel[]>> {
  const rows = await db.select().from(studentLevels);
  const byStudent = new Map<string, SkillLevel[]>();
  for (const { studentId, skill, level } of rows) byStudent.set(studentId, [...(byStudent.get(studentId) ?? []), { skill, level }]);
  return byStudent;
}

/** Replaces a student's levels; skills left empty have no row. */
export async function saveStudentLevels(studentId: string, levels: readonly SkillLevel[], tx: Db | Tx = db) {
  await tx.delete(studentLevels).where(eq(studentLevels.studentId, studentId));
  if (levels.length) await tx.insert(studentLevels).values(levels.map((entry) => ({ studentId, ...entry })));
}

/** Sets only the given skills and keeps the rest, e.g. grammar and vocabulary from the placement test. */
export async function upsertStudentLevels(studentId: string, levels: readonly SkillLevel[]) {
  if (!levels.length) return;
  await db
    .insert(studentLevels)
    .values(levels.map((entry) => ({ studentId, ...entry })))
    .onConflictDoUpdate({ target: [studentLevels.studentId, studentLevels.skill], set: { level: sql`excluded.level` } });
}
