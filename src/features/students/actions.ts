"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db/client";
import { students } from "@/db/schema";
import { saveStudentLevels } from "@/db/queries/levels";
import { SKILL_IDS, TEACHING_LEVELS, TRACK_IDS, type CefrLevel, type SkillLevel } from "@/features/levels/levels";
import { lessonTimeInput, lessonWeekdayInput } from "@/features/program/program-schema";
import { requireTeacher } from "@/lib/session";
import { createAccessToken } from "@/lib/tokens";

const optionalDate = z
  .string()
  .trim()
  .transform((value) => (value === "" ? null : value))
  .pipe(z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable());

const optionalText = z
  .string()
  .trim()
  .max(120)
  .transform((value) => (value === "" ? null : value));

const studentFields = z.object({
  // First name only: the app never stores a surname, e-mail or school.
  firstName: z.string().trim().min(1, "Podaj imię").max(40),
  grade: z.string().trim().max(20),
});

const levelChoice = z.union([z.literal(""), z.enum(TEACHING_LEVELS as [CefrLevel, ...CefrLevel[]])]);

/** `level_<skill>` selects → rows to store; an empty select means "not set". */
function levelsFrom(formData: FormData): SkillLevel[] | null {
  const levels: SkillLevel[] = [];
  for (const skill of SKILL_IDS) {
    const parsed = levelChoice.safeParse(formData.get(`level_${skill}`) ?? "");
    if (!parsed.success) return null;
    if (parsed.data) levels.push({ skill, level: parsed.data });
  }
  return levels;
}

const studentSettings = studentFields.extend({
  bannerText: optionalText,
  bannerDate: optionalDate,
  nextLessonDate: optionalDate,
  lessonWeekday: lessonWeekdayInput,
  lessonTime: lessonTimeInput,
  examDate: optionalDate,
  track: z.enum(TRACK_IDS),
  // An unchecked checkbox is missing from the form data.
  hasDyslexia: z
    .string()
    .optional()
    .transform((value) => value === "on"),
});

export type StudentFormState = { error: string | null };

export async function createStudent(_state: StudentFormState, formData: FormData): Promise<StudentFormState> {
  await requireTeacher();
  const parsed = studentFields.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const start = levelChoice.safeParse(formData.get("startLevel") ?? "");
  if (!start.success) return { error: "Nieznany poziom" };
  const student = await db.transaction(async (tx) => {
    const [created] = await tx
      .insert(students)
      .values({ ...parsed.data, accessToken: createAccessToken() })
      .returning({ id: students.id });
    if (start.data) await saveStudentLevels(created.id, SKILL_IDS.map((skill) => ({ skill, level: start.data as CefrLevel })), tx);
    return created;
  });
  redirect(`/teacher/students/${student.id}`);
}

export async function updateStudent(studentId: string, _state: StudentFormState, formData: FormData): Promise<StudentFormState> {
  await requireTeacher();
  const parsed = studentSettings.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const levels = levelsFrom(formData);
  if (!levels) return { error: "Nieznany poziom" };
  await db.transaction(async (tx) => {
    await tx.update(students).set(parsed.data).where(eq(students.id, studentId));
    await saveStudentLevels(studentId, levels, tx);
  });
  revalidatePath(`/teacher/students/${studentId}`);
  return { error: null };
}

/** The old link stops working immediately. */
export async function regenerateAccessToken(studentId: string): Promise<void> {
  await requireTeacher();
  await db.update(students).set({ accessToken: createAccessToken() }).where(eq(students.id, studentId));
  revalidatePath(`/teacher/students/${studentId}`);
}
