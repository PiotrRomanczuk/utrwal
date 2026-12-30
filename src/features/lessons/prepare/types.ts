import { z } from "zod";
import { CEFR_LEVELS, SKILL_IDS, TRACK_IDS } from "@/features/levels/levels";
import { lessonImport } from "../lesson-schema";

/** One mistake the student really made (lesson digest or app attempts). Never invented. */
export const briefError = z.object({ wrong: z.string(), right: z.string(), note: z.string().optional() });

export const appError = z.object({
  source: z.enum(["game", "matura"]),
  prompt: z.string(),
  answer: z.string(),
  expected: z.array(z.string()).min(1),
  rule: z.string().optional(),
});

export const programStep = z.object({
  position: z.number().int(),
  title: z.string(),
  grammar: z.string(),
  theme: z.string(),
  output: z.string(),
  notes: z.string(),
});

export const lessonDigest = z.object({
  covered: z.array(z.string()),
  errors: z.array(briefError),
  unfinished: z.array(z.string()),
  homeworkSaid: z.array(z.string()),
  nextPlanned: z.string(),
});

export const candidateWord = z.object({ en: z.string(), level: z.enum(CEFR_LEVELS), pos: z.string().optional() });

/** Everything the writer model may use. Only the student's first name; no surnames, contacts or tokens. */
export const prepareBrief = z.object({
  student: z.object({
    firstName: z.string().min(1),
    track: z.enum(TRACK_IDS),
    levels: z.partialRecord(z.enum(SKILL_IDS), z.enum(CEFR_LEVELS)),
    grade: z.string().nullable(),
    hasDyslexia: z.boolean(),
  }),
  lessonDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  programStep: programStep.nullable(),
  /** Matura book unit for matura tracks (content/matura/units.json); mentioned in planMd. */
  maturaUnit: z.object({ id: z.string(), title: z.string() }).nullable().default(null),
  nextPlanned: z.string(),
  digest: lessonDigest.nullable(),
  appErrors: z.array(appError),
  knownItems: z.array(z.string()),
  candidateWords: z.array(candidateWord),
  profile: z.unknown().nullable(),
});

export type BriefError = z.infer<typeof briefError>;
export type AppError = z.infer<typeof appError>;
export type ProgramStep = z.infer<typeof programStep>;
export type LessonDigest = z.infer<typeof lessonDigest>;
export type CandidateWord = z.infer<typeof candidateWord>;
export type PrepareBrief = z.infer<typeof prepareBrief>;

/** lessonImport + the teacher-only plan and the reasoning behind it. */
export const preparedLesson = lessonImport.extend({
  planMd: z.string().trim().min(1),
  rationaleMd: z.string().trim().min(1),
});
export type PreparedLesson = z.infer<typeof preparedLesson>;

export const checkResult = z.object({ ok: z.boolean(), summary: z.string(), details: z.array(z.string()) });
export type CheckResult = z.infer<typeof checkResult>;

/** Report of one preparation run. The integrator reconciles it with the DB column shape. */
export const prepReportShape = z.object({
  generatedAt: z.string(),
  models: z.object({ writer: z.string(), solver: z.string(), reviewer: z.string().nullable() }),
  attempts: z.number().int(),
  checks: z.object({ A: checkResult, B: checkResult, C: checkResult, D: checkResult }),
});
export type PrepReport = z.infer<typeof prepReportShape>;

export type PrepareStatus = "ready" | "failed" | "retry-later";
