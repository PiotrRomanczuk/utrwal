import { createHash } from "node:crypto";
import { z } from "zod";

const formats = ["mc_text", "wordform", "open_cloze", "transform", "gramm", "translate", "lexset"] as const;

export const unitSchema = z.object({
  id: z.string().regex(/^[GSRP]\d{1,2}$/),
  track: z.enum(["G", "S", "R", "P"]),
  title: z.string().min(1),
  summary: z.string(),
  cheatsheetMd: z.string(),
});

export const bankItemSchema = z
  .object({
    sheet: z.string().regex(/^\d{4}-\d{2}$/).nullable().default(null),
    task: z.string().nullable().default(null),
    number: z.string().nullable().default(null),
    unitId: z.string(),
    format: z.enum(formats),
    stem: z.string().includes("___"),
    sourceSentence: z.string().nullable().default(null),
    keyword: z.string().nullable().default(null),
    words: z.array(z.string()).default([]),
    plFragment: z.string().nullable().default(null),
    accepted: z.array(z.string().min(1)).min(1),
    rejected: z.array(z.object({ answer: z.string(), reason: z.string() })).default([]),
    rule: z.string().default(""),
    wordLimit: z.number().int().positive().nullable().default(null),
    nationalPct: z.number().int().min(0).max(100).nullable().default(null),
  })
  .superRefine((item, ctx) => {
    if (item.format === "transform" && !(item.sourceSentence && item.keyword)) {
      ctx.addIssue({ code: "custom", message: `${item.sheet} ${item.number}: transform needs sourceSentence and keyword` });
    }
    if (item.format === "mc_text" && item.words.length !== 4) {
      ctx.addIssue({ code: "custom", message: `${item.sheet} ${item.number}: mc_text needs 4 options` });
    }
    if (item.format === "translate" && !item.plFragment) {
      ctx.addIssue({ code: "custom", message: `${item.sheet} ${item.number}: translate needs plFragment` });
    }
  });

export type BankItem = z.infer<typeof bankItemSchema>;

/** Stable id from sheet and number so re-seeding updates rows instead of orphaning attempts. */
export function bankItemId(item: Pick<BankItem, "sheet" | "number" | "stem">): string {
  const key = item.sheet && item.number ? `${item.sheet}:${item.number}` : `stem:${item.stem}`;
  const hex = createHash("sha1").update(`matura:${key}`).digest("hex");
  const variant = ((parseInt(hex[16], 16) & 0x3) | 0x8).toString(16);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-5${hex.slice(13, 16)}-${variant}${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}
