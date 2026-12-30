import { z } from "zod";

export const MAX_ANSWER_LENGTH = 2000;

const answerInput = z.object({
  taskId: z.uuid(),
  // Spelling is never checked; only the length and "not empty" matter.
  text: z.string().trim().min(1).max(MAX_ANSWER_LENGTH),
});

export type AnswerInput = z.infer<typeof answerInput>;

/** Server-boundary check for a written homework answer; null means reject. */
export function parseAnswer(taskId: unknown, text: unknown): AnswerInput | null {
  const parsed = answerInput.safeParse({ taskId, text });
  return parsed.success ? parsed.data : null;
}
