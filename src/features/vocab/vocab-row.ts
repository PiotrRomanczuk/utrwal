import { z } from "zod";
import { CEFR_LEVELS } from "../levels/levels";

export type VocabExample = { en: string; pl: string };
export type VocabFamilyWord = { word: string; pos: string; pl: string };

const text = z.string().trim().min(1);

/** One line of the dictionary JSONL handed to `npm run vocab:import`. */
export const vocabRow = z.object({
  headword: text,
  pos: text,
  level: z.enum(CEFR_LEVELS),
  pl: text,
  examples: z.array(z.object({ en: text, pl: text })).max(2),
  collocations: z.array(text).max(6).default([]),
  family: z.array(z.object({ word: text, pos: text, pl: text })).max(8).default([]),
  source: z.enum(["cefrj", "octanove"]),
  examCount: z.number().int().min(0).default(0),
  isVerified: z.boolean(),
});
export type VocabRow = z.infer<typeof vocabRow>;

/** Parses JSONL text; returns valid rows and one message per bad line (1-based line numbers). */
export function parseVocabJsonl(content: string): { rows: VocabRow[]; errors: string[] } {
  const rows: VocabRow[] = [];
  const errors: string[] = [];
  for (const [index, line] of content.split("\n").entries()) {
    if (!line.trim()) continue;
    let candidate: unknown;
    try {
      candidate = JSON.parse(line);
    } catch {
      errors.push(`linia ${index + 1}: niepoprawny JSON`);
      continue;
    }
    const parsed = vocabRow.safeParse(candidate);
    if (parsed.success) rows.push(parsed.data);
    else errors.push(`linia ${index + 1}: ${parsed.error.issues.map((issue) => `${issue.path.join(".")} ${issue.message}`).join("; ")}`);
  }
  return { rows, errors };
}

/** The last row wins when a headword + part of speech repeats, so a file can carry corrections after the draft. */
export function dedupeVocabRows(rows: VocabRow[]): VocabRow[] {
  return [...new Map(rows.map((row) => [`${row.headword}|${row.pos}`, row])).values()];
}
