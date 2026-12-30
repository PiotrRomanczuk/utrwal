import { integer, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { lessons, students } from "./schema";

/**
 * A student's programme, one row per planned lesson step. The nightly preparation picks the
 * first step without `done_at`; `lesson_id` points at the lesson that covered it.
 */
export const programSteps = pgTable(
  "program_steps",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    title: text("title").notNull(),
    grammar: text("grammar").notNull().default(""),
    theme: text("theme").notNull().default(""),
    /** What the student can produce after the step ("opowiada o weekendzie w Past Simple"). */
    output: text("output").notNull().default(""),
    notes: text("notes").notNull().default(""),
    lessonId: uuid("lesson_id").references(() => lessons.id, { onDelete: "set null" }),
    doneAt: timestamp("done_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  // Unique so the seed can upsert by (student, position).
  (t) => [uniqueIndex("program_steps_student_position_idx").on(t.studentId, t.position)],
);
