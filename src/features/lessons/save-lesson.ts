import { and, eq, notInArray } from "drizzle-orm";
import type { Db } from "@/db/client";
import { exercises, items, lessons, tasks } from "@/db/schema";
import type { LessonDraft } from "./lesson-schema";
import { prepReport, type PrepReport, type PrepStatus } from "./prep-report";

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

function keptIds(rows: Array<{ id?: string }>): string[] {
  return rows.flatMap((row) => (row.id ? [row.id] : []));
}

/** Rows keep their ids so practice history survives edits; rows missing from the draft are removed. */
async function syncItems(tx: Tx, lessonId: string, studentId: string, draft: LessonDraft) {
  const keep = keptIds(draft.items);
  const scope = eq(items.lessonId, lessonId);
  await tx.delete(items).where(keep.length ? and(scope, notInArray(items.id, keep)) : scope);
  for (const [position, item] of draft.items.entries()) {
    const { id, ...fields } = item;
    const values = { ...fields, lessonId, studentId, position };
    if (id) await tx.update(items).set(values).where(and(eq(items.id, id), scope));
    else await tx.insert(items).values(values);
  }
}

async function syncExercises(tx: Tx, lessonId: string, draft: LessonDraft) {
  const keep = keptIds(draft.exercises);
  const scope = eq(exercises.lessonId, lessonId);
  await tx.delete(exercises).where(keep.length ? and(scope, notInArray(exercises.id, keep)) : scope);
  for (const [position, exercise] of draft.exercises.entries()) {
    const { id, ...fields } = exercise;
    const values = { ...fields, lessonId, position };
    if (id) await tx.update(exercises).set(values).where(and(eq(exercises.id, id), scope));
    else await tx.insert(exercises).values(values);
  }
}

async function syncTasks(tx: Tx, lessonId: string, draft: LessonDraft) {
  const keep = keptIds(draft.tasks);
  const scope = eq(tasks.lessonId, lessonId);
  await tx.delete(tasks).where(keep.length ? and(scope, notInArray(tasks.id, keep)) : scope);
  for (const [position, task] of draft.tasks.entries()) {
    if (task.id) {
      await tx.update(tasks).set({ text: task.text, game: task.game, position }).where(and(eq(tasks.id, task.id), scope));
    } else {
      await tx.insert(tasks).values({ text: task.text, game: task.game, lessonId, position });
    }
  }
}

export async function saveLessonDraft(db: Db, lessonId: string, draft: LessonDraft): Promise<boolean> {
  return db.transaction(async (tx) => {
    const [lesson] = await tx
      .update(lessons)
      .set({
        lessonDate: draft.lessonDate,
        title: draft.title,
        notesMd: draft.notesMd,
        corrections: draft.corrections,
        teacherNotesMd: draft.teacherNotesMd,
        // Undefined leaves the stored plan alone: drizzle skips undefined keys in set().
        planMd: draft.planMd,
        rationaleMd: draft.rationaleMd,
        updatedAt: new Date(),
      })
      .where(eq(lessons.id, lessonId))
      .returning({ studentId: lessons.studentId });
    if (!lesson) return false;
    await syncItems(tx, lessonId, lesson.studentId, draft);
    await syncExercises(tx, lessonId, draft);
    await syncTasks(tx, lessonId, draft);
    return true;
  });
}

/** Creates a new lesson from a draft (used by the import script and seed). */
export async function createLessonFromDraft(
  db: Db,
  studentId: string,
  draft: LessonDraft,
  isPublished: boolean,
): Promise<string> {
  const [lesson] = await db
    .insert(lessons)
    .values({ studentId, lessonDate: draft.lessonDate, isPublished })
    .returning({ id: lessons.id });
  await saveLessonDraft(db, lesson.id, draft);
  return lesson.id;
}


export type LessonPrep = { status: PrepStatus; report?: PrepReport | null };

/** Records the nightly preparation state; the report is validated so the panel can always read it. */
export async function saveLessonPrep(db: Db, lessonId: string, prep: LessonPrep): Promise<boolean> {
  const report = prep.report ? prepReport.parse(prep.report) : null;
  const updated = await db
    .update(lessons)
    .set({ prepStatus: prep.status, prepReport: report, updatedAt: new Date() })
    .where(eq(lessons.id, lessonId))
    .returning({ id: lessons.id });
  return updated.length > 0;
}
