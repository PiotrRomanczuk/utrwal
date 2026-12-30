import { pgEnum, pgTable, primaryKey, uuid } from "drizzle-orm/pg-core";
import { CEFR_LEVELS, SKILL_IDS } from "../features/levels/levels";
import { students } from "./schema";

export const cefrLevel = pgEnum("cefr_level", CEFR_LEVELS);
export const skillEnum = pgEnum("skill", SKILL_IDS);

/** A student's level per skill (LN-16): grammar can be B2 while spelling-heavy writing stays B1. No row = not set. */
export const studentLevels = pgTable(
  "student_levels",
  {
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    skill: skillEnum("skill").notNull(),
    level: cefrLevel("level").notNull(),
  },
  (t) => [primaryKey({ columns: [t.studentId, t.skill] })],
);
