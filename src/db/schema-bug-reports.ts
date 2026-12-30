import { customType, index, integer, pgEnum, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { students } from "./schema";

export const bugReporter = pgEnum("bug_reporter", ["student", "teacher"]);
export const bugStatus = pgEnum("bug_status", ["new", "done"]);

const bytea = customType<{ data: Buffer }>({ dataType: () => "bytea" });

/**
 * "Zgłoś błąd" from the testing phase. The page path never holds the student's secret token
 * (see features/bug-reports/report-input.ts); a deleted student keeps their reports, unattributed.
 */
export const bugReports = pgTable(
  "bug_reports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reporter: bugReporter("reporter").notNull(),
    studentId: uuid("student_id").references(() => students.id, { onDelete: "set null" }),
    description: text("description").notNull().default(""),
    pagePath: text("page_path").notNull(),
    viewport: text("viewport").notNull().default(""),
    userAgent: text("user_agent").notNull().default(""),
    status: bugStatus("status").notNull().default("new"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("bug_reports_status_idx").on(t.status, t.createdAt)],
);

/** Screenshots live in the database so the nightly dump (NAS + Drive) covers them too. */
export const bugReportImages = pgTable(
  "bug_report_images",
  {
    reportId: uuid("report_id")
      .notNull()
      .references(() => bugReports.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    mime: text("mime").notNull(),
    bytes: bytea("bytes").notNull(),
  },
  (t) => [primaryKey({ columns: [t.reportId, t.position] })],
);
