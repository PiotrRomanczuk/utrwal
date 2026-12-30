import { date, integer, pgTable, primaryKey, text } from "drizzle-orm/pg-core";

/**
 * Anonymous counters of the public pages: one row per day, event, detail and campaign, holding only
 * a number. No visitor id, IP or cookie is stored, so nothing here is personal data.
 */
export const siteStats = pgTable(
  "site_stats",
  {
    day: date("day").notNull(),
    /** One of STAT_EVENTS, e.g. "test_finish". */
    event: text("event").notNull(),
    /** Event detail, e.g. the level "B1" or the form "home"; "" when none. */
    detail: text("detail").notNull().default(""),
    /** utm_source of the page, e.g. "instagram"; "" without a campaign link. */
    utmSource: text("utm_source").notNull().default(""),
    count: integer("count").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.day, t.event, t.detail, t.utmSource] })],
);
