import { index, integer, jsonb, pgEnum, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { students } from "./schema";

/** Exam task formats CKE allows in "znajomość środków językowych" (informator 2024/25, s. 16). */
export const maturaFormat = pgEnum("matura_format", [
  "mc_text",
  "wordform",
  "open_cloze",
  "transform",
  "gramm",
  "translate",
  "lexset",
]);
export const maturaTrack = pgEnum("matura_track", ["G", "S", "R", "P"]);
export const unitStatus = pgEnum("matura_unit_status", ["new", "lesson", "practice", "mastered", "review"]);
export const maturaVerdict = pgEnum("matura_verdict", ["ok", "spelling", "bad", "over"]);
export const maturaMode = pgEnum("matura_mode", ["practice", "sheet"]);

/** A chapter of the exam book (G1…P7); shared by every student preparing for the exam. */
export const maturaUnits = pgTable("matura_units", {
  id: text("id").primaryKey(),
  track: maturaTrack("track").notNull(),
  title: text("title").notNull(),
  summary: text("summary").notNull().default(""),
  cheatsheetMd: text("cheatsheet_md").notNull().default(""),
  position: integer("position").notNull().default(0),
});

export type RejectedAnswer = { answer: string; reason: string };

/** One exam item with the answers CKE accepted and the wrong ones its marking guide explains. */
export const maturaItems = pgTable(
  "matura_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    unitId: text("unit_id")
      .notNull()
      .references(() => maturaUnits.id, { onDelete: "cascade" }),
    format: maturaFormat("format").notNull(),
    /** Exam sheet and task, e.g. sheet "2026-05", task "9", number "9.2"; null for teacher-made items. */
    sheet: text("sheet"),
    task: text("task"),
    number: text("number"),
    /** Text with "___" where the answer goes. */
    stem: text("stem").notNull(),
    sourceSentence: text("source_sentence"),
    keyword: text("keyword"),
    /** Word in brackets (wordform), the word box, the bracketed words (gramm) or A–D options. */
    words: text("words").array().notNull().default([]),
    plFragment: text("pl_fragment"),
    accepted: text("accepted").array().notNull(),
    rejected: jsonb("rejected").$type<RejectedAnswer[]>().notNull().default([]),
    rule: text("rule").notNull().default(""),
    wordLimit: integer("word_limit"),
    nationalPct: integer("national_pct"),
    position: integer("position").notNull().default(0),
  },
  (t) => [index("matura_items_unit_idx").on(t.unitId), index("matura_items_sheet_idx").on(t.sheet, t.task)],
);

export const maturaProgress = pgTable(
  "matura_progress",
  {
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    unitId: text("unit_id")
      .notNull()
      .references(() => maturaUnits.id, { onDelete: "cascade" }),
    status: unitStatus("status").notNull().default("new"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.studentId, t.unitId] })],
);

export const maturaAttempts = pgTable(
  "matura_attempts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    itemId: uuid("item_id")
      .notNull()
      .references(() => maturaItems.id, { onDelete: "cascade" }),
    answer: text("answer").notNull(),
    verdict: maturaVerdict("verdict").notNull(),
    mode: maturaMode("mode").notNull().default("practice"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("matura_attempts_student_idx").on(t.studentId, t.createdAt)],
);
