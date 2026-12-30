import { z } from "zod";
import { GAME_SLUGS } from "@/features/games/catalog";
import { ORDER_STEPS } from "@/features/games/logic/order";
import { SORT_GROUPS } from "@/features/games/logic/sort";

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data w formacie RRRR-MM-DD");
const optionalText = z
  .string()
  .trim()
  .nullish()
  .transform((value) => (value ? value : null));

export const itemInput = z.object({
  id: z.uuid().optional(),
  kind: z.enum(["word", "idiom", "irregular_verb"]),
  en: z.string().trim().min(1),
  pl: z.string().trim().min(1),
  example: optionalText,
  ipa: optionalText,
  past: optionalText,
  pastParticiple: optionalText,
});

export const TFNI_ANSWERS = ["T", "F", "NI"] as const;
export const MC_LETTERS = ["A", "B", "C", "D"] as const;

/**
 * gap / fix: prompt + accepted answers. tfni: prompt is a statement about `context` (a short
 * reading text) and the only answer is T, F or NI, as in contest and exam papers.
 * mc: a question about `context` with four `options` in paper order; the answer is the letter A–D.
 * sort: `prompt` is one tile, `context` the question of its board, `options` the groups and the answer the tile's group.
 * order: `answers` are the steps, first to last.
 */
export const exerciseInput = z
  .object({
    id: z.uuid().optional(),
    type: z.enum(["gap", "fix", "tfni", "mc", "sort", "order"]),
    prompt: z.string().trim().min(1),
    answers: z.array(z.string().trim().min(1)).min(1),
    explanation: z.string().trim().default(""),
    context: optionalText,
    options: z.array(z.string().trim().min(1)).max(SORT_GROUPS.max).optional(),
  })
  .superRefine((exercise, ctx) => {
    if (exercise.type === "mc") {
      if (exercise.options?.length !== MC_LETTERS.length) ctx.addIssue({ code: "custom", path: ["options"], message: "Pytanie A–D: dokładnie 4 odpowiedzi" });
      if (exercise.answers.length !== 1 || !(MC_LETTERS as readonly string[]).includes(exercise.answers[0])) {
        ctx.addIssue({ code: "custom", path: ["answers"], message: "Pytanie A–D: jedna odpowiedź A, B, C albo D" });
      }
      if (!exercise.context) ctx.addIssue({ code: "custom", path: ["context"], message: "Pytanie A–D wymaga tekstu (context)" });
      return;
    }
    if (exercise.type === "sort") {
      const groups = exercise.options ?? [];
      if (groups.length < SORT_GROUPS.min || new Set(groups).size !== groups.length) ctx.addIssue({ code: "custom", path: ["options"], message: `Sortowanie: od ${SORT_GROUPS.min} do ${SORT_GROUPS.max} różnych grup` });
      if (exercise.answers.length !== 1 || !groups.includes(exercise.answers[0])) ctx.addIssue({ code: "custom", path: ["answers"], message: "Sortowanie: odpowiedź to nazwa jednej z grup" });
      if (!exercise.context) ctx.addIssue({ code: "custom", path: ["context"], message: "Sortowanie wymaga pytania nad grupami (context)" });
      return;
    }
    if (exercise.type === "order") {
      const count = exercise.answers.length;
      if (count < ORDER_STEPS.min || count > ORDER_STEPS.max) ctx.addIssue({ code: "custom", path: ["answers"], message: `Kolejność: od ${ORDER_STEPS.min} do ${ORDER_STEPS.max} kroków` });
      return;
    }
    if (exercise.type !== "tfni") return;
    if (exercise.answers.length !== 1 || !(TFNI_ANSWERS as readonly string[]).includes(exercise.answers[0])) {
      ctx.addIssue({ code: "custom", path: ["answers"], message: "Zadanie P/F/BI: jedna odpowiedź T, F albo NI" });
    }
    if (!exercise.context) ctx.addIssue({ code: "custom", path: ["context"], message: "Zadanie P/F/BI wymaga tekstu (context)" });
  });

export const taskInput = z.object({
  id: z.uuid().optional(),
  text: z.string().trim().min(1),
  game: z
    .enum(GAME_SLUGS)
    .nullish()
    .transform((value) => value ?? null),
});

/** Whole-lesson payload saved from the editor. */
export const lessonDraft = z.object({
  lessonDate: isoDate,
  title: z.string().trim().max(200),
  notesMd: z.string().max(20000),
  corrections: z.array(z.string().trim().min(1)).max(30),
  teacherNotesMd: z.string().max(5000),
  /** Teacher-only; left out = keep what is stored (older callers never send them). */
  planMd: z.string().max(20000).optional(),
  rationaleMd: z.string().max(10000).optional(),
  items: z.array(itemInput).max(300),
  exercises: z.array(exerciseInput).max(100),
  tasks: z.array(taskInput).max(30),
});

/** JSON generated from a lesson transcript; tasks may be plain strings. */
export const lessonImport = z.object({
  lessonDate: isoDate,
  title: z.string().trim().default(""),
  notesMd: z.string().default(""),
  corrections: z.array(z.string().trim().min(1)).default([]),
  teacherNotesMd: z.string().default(""),
  /** 60-minute plan and the reasons behind the lesson; teacher-only. */
  planMd: z.string().default(""),
  rationaleMd: z.string().default(""),
  items: z.array(itemInput.omit({ id: true })).default([]),
  exercises: z.array(exerciseInput).default([]),
  tasks: z.array(z.union([z.string().trim().min(1), taskInput.omit({ id: true })])).default([]),
});

export type ItemInput = z.infer<typeof itemInput>;
export type ExerciseInput = z.infer<typeof exerciseInput>;
export type TaskInput = z.infer<typeof taskInput>;
export type LessonDraft = z.infer<typeof lessonDraft>;
export type LessonImport = z.infer<typeof lessonImport>;

export function importToDraft(payload: LessonImport): LessonDraft {
  return {
    ...payload,
    // A pasted JSON never points at existing rows.
    exercises: payload.exercises.map((exercise) => ({ ...exercise, id: undefined })),
    tasks: payload.tasks.map((task) => (typeof task === "string" ? { text: task, game: null } : task)),
  };
}
