"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db/client";
import { maturaAttempts, maturaItems, maturaProgress } from "@/db/schema-matura";
import { getStudentByToken } from "@/db/queries/student";
import { isDemoToken } from "@/lib/demo";
import { requireTeacher } from "@/lib/session";
import { checkAnswer, type CheckResult } from "./check";

const answerInput = z.object({
  itemId: z.uuid(),
  answer: z.string().max(200),
  mode: z.enum(["practice", "sheet"]),
});

/**
 * Re-checks on the server (the browser only shows its own verdict for speed) and stores the attempt.
 * The secret token is the only credential; the demo account never writes.
 */
export async function recordMaturaAnswer(token: string, input: z.input<typeof answerInput>): Promise<CheckResult | null> {
  const parsed = answerInput.safeParse(input);
  const student = await getStudentByToken(token);
  if (!parsed.success || !student) return null;
  const [item] = await db
    .select({ accepted: maturaItems.accepted, rejected: maturaItems.rejected, rule: maturaItems.rule, wordLimit: maturaItems.wordLimit })
    .from(maturaItems)
    .where(eq(maturaItems.id, parsed.data.itemId));
  if (!item) return null;
  const result = checkAnswer(item, parsed.data.answer, student.hasDyslexia);
  if (!isDemoToken(token)) {
    await db.insert(maturaAttempts).values({
      studentId: student.id,
      itemId: parsed.data.itemId,
      answer: parsed.data.answer.trim(),
      verdict: result.verdict,
      mode: parsed.data.mode,
    });
  }
  return result;
}

const statusInput = z.object({
  unitId: z.string().regex(/^[GSRP]\d{1,2}$/),
  status: z.enum(["new", "lesson", "practice", "mastered", "review"]),
});

export async function setUnitStatus(studentId: string, formData: FormData): Promise<void> {
  await requireTeacher();
  const parsed = statusInput.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  const { unitId, status } = parsed.data;
  await db
    .insert(maturaProgress)
    .values({ studentId, unitId, status })
    .onConflictDoUpdate({ target: [maturaProgress.studentId, maturaProgress.unitId], set: { status, updatedAt: new Date() } });
  revalidatePath(`/teacher/students/${studentId}/matura`);
}
