import { date, index, integer, jsonb, pgEnum, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import type { IssueContent } from "../features/newsletter/content";
import { subscribers } from "./schema-subscribers";

export const newsletterStatus = pgEnum("newsletter_status", ["draft", "approved", "sending", "sent"]);
export const newsletterSendStatus = pgEnum("newsletter_send_status", ["pending", "sending", "sent", "failed"]);

/**
 * "Ściąga tygodnia": one issue per week. The job drafts it on Thursday, the teacher edits and approves it in
 * /teacher/newsletter, and the send job mails it to every confirmed subscriber at `scheduled_for`.
 */
export const newsletterIssues = pgTable("newsletter_issues", {
  id: uuid("id").primaryKey().defaultRandom(),
  /** Monday of the ISO week (Europe/Warsaw); unique, so re-running the draft job changes nothing. */
  week: date("week").notNull().unique(),
  status: newsletterStatus("status").notNull().default("draft"),
  subject: text("subject").notNull(),
  preheader: text("preheader").notNull(),
  content: jsonb("content").$type<IssueContent>().notNull(),
  scheduledFor: timestamp("scheduled_for", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  approvedAt: timestamp("approved_at", { withTimezone: true }),
  sentAt: timestamp("sent_at", { withTimezone: true }),
});

/**
 * One row per issue and recipient: makes sending resumable and never doubles a mail. No address is kept here,
 * and unsubscribing (deleting the subscriber) deletes the rows too.
 */
export const newsletterSends = pgTable(
  "newsletter_sends",
  {
    issueId: uuid("issue_id")
      .notNull()
      .references(() => newsletterIssues.id, { onDelete: "cascade" }),
    subscriberId: uuid("subscriber_id")
      .notNull()
      .references(() => subscribers.id, { onDelete: "cascade" }),
    status: newsletterSendStatus("status").notNull().default("pending"),
    attempts: integer("attempts").notNull().default(0),
    providerId: text("provider_id"),
    error: text("error"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    sentAt: timestamp("sent_at", { withTimezone: true }),
  },
  (t) => [primaryKey({ columns: [t.issueId, t.subscriberId] }), index("newsletter_sends_issue_status_idx").on(t.issueId, t.status)],
);
