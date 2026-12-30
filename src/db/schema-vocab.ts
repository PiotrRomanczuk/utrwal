import { boolean, index, integer, jsonb, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import type { VocabExample, VocabFamilyWord } from "../features/vocab/vocab-row";
import { cefrLevel } from "./schema-levels";

/**
 * Shared English–Polish dictionary with CEFR levels (LN-19 source data): CEFR-J A1–B2 and Octanove C1–C2 headwords,
 * Polish meanings, examples, collocations and word family. `isVerified` = reviewed by Claude; the rest is a local-LLM draft.
 * Collections and games pick words from here; nothing student-specific lives in this table.
 */
export const vocabEntries = pgTable(
  "vocab_entries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    headword: text("headword").notNull(),
    pos: text("pos").notNull(),
    level: cefrLevel("level").notNull(),
    pl: text("pl").notNull(),
    examples: jsonb("examples").$type<VocabExample[]>().notNull().default([]),
    collocations: jsonb("collocations").$type<string[]>().notNull().default([]),
    family: jsonb("family").$type<VocabFamilyWord[]>().notNull().default([]),
    /** Where the headword and level come from: "cefrj" or "octanove" (licences in docs/reference/cefr-data/README.md). */
    source: text("source").notNull(),
    /** Occurrences in matura rozszerzona papers F2015 + F2023 (sheets and transcripts); ranks words for exam practice. */
    examCount: integer("exam_count").notNull().default(0),
    isVerified: boolean("is_verified").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique("vocab_entries_headword_pos_unique").on(t.headword, t.pos), index("vocab_entries_level_idx").on(t.level)],
);
