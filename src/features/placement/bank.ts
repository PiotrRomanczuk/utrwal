import { readFileSync } from "node:fs";
import { z } from "zod";
import { contentFile } from "@/lib/content-file";
import { PLACEMENT_LEVELS, type PlacementLevel } from "./levels";

const question = z
  .object({
    id: z.string().regex(/^[A-C][12]-\d$/),
    level: z.enum(PLACEMENT_LEVELS),
    skill: z.enum(["grammar", "vocabulary"]),
    prompt: z.string().includes("___"),
    options: z.array(z.string()).length(4),
    answer: z.string(),
    source: z.string(),
  })
  .refine((entry) => entry.options.includes(entry.answer), "the answer must be one of the options");
export type Question = z.infer<typeof question>;

/** What the browser gets: no answer and no source. */
export type PublicQuestion = Pick<Question, "id" | "level" | "skill" | "prompt" | "options">;

export const QUESTIONS: readonly Question[] = z
  .object({ items: z.array(question) })
  .parse(JSON.parse(readFileSync(contentFile("placement/questions.json"), "utf8"))).items;

export function stageOf(lvl: PlacementLevel): Question[] {
  return QUESTIONS.filter((entry) => entry.level === lvl);
}

export function publicStage(lvl: PlacementLevel): PublicQuestion[] {
  return stageOf(lvl).map(({ id, level, skill, prompt, options }) => ({ id, level, skill, prompt, options }));
}
