import { z } from "zod";
import { PLACEMENT_LEVELS, type PlacementLevel } from "@/features/placement/levels";

const text = z.string().trim().min(1);

export const mistakeSchema = z.object({ key: text, wrong: text, right: text, why: text });
export type Mistake = z.infer<typeof mistakeSchema>;

export const wordSchema = z.object({ en: text, pl: text, example: text });
export type IssueWord = z.infer<typeof wordSchema>;

export const quizSchema = z
  .object({ question: text, options: z.array(text).length(3), answerIndex: z.number().int().min(0).max(2) })
  .strict();
export type IssueQuiz = z.infer<typeof quizSchema>;

export const levelBlockSchema = z.object({ words: z.array(wordSchema).min(1).max(3), quiz: quizSchema });
export type LevelBlock = z.infer<typeof levelBlockSchema>;

/** Everything one weekly issue says, stored as `newsletter_issues.content` and checked on every read and write. */
export const issueContentSchema = z.object({
  mistake: z.object({ key: text, wrong: text, right: text, paragraphs: z.array(text).min(1).max(4) }),
  levels: z.partialRecord(z.enum(PLACEMENT_LEVELS), levelBlockSchema),
});
export type IssueContent = z.infer<typeof issueContentSchema>;

/** A subscriber without a test result reads the A2 block: the level of the eighth-grade exam. */
export const DEFAULT_LEVEL: PlacementLevel = "A2";

export function levelFor(level: string | null): PlacementLevel {
  return (PLACEMENT_LEVELS as readonly string[]).includes(level ?? "") ? (level as PlacementLevel) : DEFAULT_LEVEL;
}

/** The block for a level, falling back to A2 when that level has no words (e.g. C1 before the C1 import). */
export function blockFor(content: IssueContent, level: string | null): { level: PlacementLevel; block: LevelBlock } | null {
  const wanted = levelFor(level);
  const block = content.levels[wanted] ?? content.levels[DEFAULT_LEVEL];
  if (!block) return null;
  return { level: content.levels[wanted] ? wanted : DEFAULT_LEVEL, block };
}
