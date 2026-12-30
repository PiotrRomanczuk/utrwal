import { z } from "zod";
import { splitParagraphs } from "./email/escape";

const line = (max: number) => z.string().trim().min(1).max(max);

/** The editor form of a draft: the texts only; the words come from the dictionary and are not edited here. */
const editForm = z.object({
  subject: line(120),
  preheader: line(200),
  wrong: line(200),
  right: line(200),
  paragraphs: z
    .string()
    .transform(splitParagraphs)
    .pipe(z.array(z.string().max(1200)).min(1).max(4)),
});
export type IssueEdit = z.infer<typeof editForm>;

export function parseIssueEdit(formData: FormData): IssueEdit | null {
  const parsed = editForm.safeParse(Object.fromEntries(["subject", "preheader", "wrong", "right", "paragraphs"].map((key) => [key, formData.get(key) ?? ""])));
  return parsed.success ? parsed.data : null;
}
