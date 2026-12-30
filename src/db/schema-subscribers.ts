import { index, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { cefrLevel } from "./schema-levels";

/**
 * The mailing list from public pages (the home page and the result of /test-poziomu). Only what a
 * newsletter needs: the address, where and when consent was given, the campaign that brought the
 * visitor and the test level to pick materials. Unsubscribing deletes the row, and so does an
 * address left unconfirmed for 7 days.
 * Never linked to a student: students have no e-mail in this app.
 */
export const subscribers = pgTable(
  "subscribers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Stored trimmed and lower-cased, so one address is one row. */
    email: text("email").notNull().unique(),
    /** Form the address came from: "placement" or "home". */
    source: text("source").notNull(),
    /** utm_* of the page the form was on, e.g. instagram / social / bio; null without a campaign link. */
    utmSource: text("utm_source"),
    utmMedium: text("utm_medium"),
    utmCampaign: text("utm_campaign"),
    /** Placement result at sign-up; null = beginner or not from the test. */
    level: cefrLevel("level"),
    /** Secret in the confirm and unsubscribe links of every e-mail; works without logging in. */
    unsubscribeToken: uuid("unsubscribe_token").notNull().unique().defaultRandom(),
    consentAt: timestamp("consent_at", { withTimezone: true }).notNull().defaultNow(),
    /** Double opt-in: null until the link in the confirmation mail is used; only confirmed rows get issues. */
    confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
    /** Last confirmation mail, so the form cannot flood someone's inbox (one per 24 h). */
    confirmSentAt: timestamp("confirm_sent_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("subscribers_created_idx").on(t.createdAt)],
);
