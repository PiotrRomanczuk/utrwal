import { z } from "zod";

const shortText = (max: number) => z.string().trim().max(max);

/** "18:30"; empty → null. */
export const lessonTimeInput = z
  .string()
  .trim()
  .transform((value) => (value === "" ? null : value))
  .pipe(z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Godzina w formacie GG:MM").nullable());

/** Select value "0"…"6" (0 = niedziela); empty → null. */
export const lessonWeekdayInput = z
  .string()
  .trim()
  .transform((value) => (value === "" ? null : Number(value)))
  .pipe(z.number().int().min(0).max(6).nullable());

/** One step as typed in the panel. */
export const programStepInput = z.object({
  title: shortText(160).min(1, "Podaj tytuł kroku"),
  grammar: shortText(200).default(""),
  theme: shortText(200).default(""),
  output: shortText(300).default(""),
  notes: shortText(2000).default(""),
});

/** One step in the seed file; position is the order in the programme. */
export const programSeedStep = programStepInput.extend({
  position: z.number().int().positive(),
  isDone: z.boolean().default(false),
});

export const programSeedFile = z.object({
  students: z.array(
    z.object({
      firstName: z.string().trim().min(1),
      lessonWeekday: z.number().int().min(0).max(6).nullable().default(null),
      lessonTime: z
        .string()
        .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
        .nullable()
        .default(null),
      profile: z.record(z.string(), z.unknown()).nullable().default(null),
      steps: z.array(programSeedStep).default([]),
    }),
  ),
});

export type ProgramStepInput = z.infer<typeof programStepInput>;
export type ProgramSeedFile = z.infer<typeof programSeedFile>;

export const WEEKDAYS_PL = ["niedziela", "poniedziałek", "wtorek", "środa", "czwartek", "piątek", "sobota"] as const;
