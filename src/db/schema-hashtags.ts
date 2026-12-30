import { bigint, pgEnum, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";

export const hashtagStatus = pgEnum("hashtag_status", ["kandydat", "aktywny", "wycofany"]);

/**
 * Hashtag library for planned posts. A post gets 1 brand tag, up to 2
 * series tags, up to 2 topic tags (matched by keywords) and fills up with general tags; only `aktywny`
 * rows are used. Popularity is measured by hand (TikTok Creative Center, app search) and stored with
 * its date, so a tag is chosen from numbers, not from memory.
 */
export const socialHashtags = pgTable(
  "social_hashtags",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** With the leading #, as published. */
    tag: text("tag").notNull(),
    /** "instagram" (also used for Facebook) or "tiktok". */
    platform: text("platform").notNull(),
    /** "marka", "seria", "temat" or "ogolny" (features/social/hashtags.ts LAYERS). */
    layer: text("layer").notNull(),
    /** For a series tag: the social_posts.series it belongs to. */
    series: text("series"),
    /** For a topic tag: lower-case phrases looked up in the post's topic, caption and slides. */
    keywords: text("keywords").array().notNull().default([]),
    status: hashtagStatus("status").notNull().default("kandydat"),
    /** Last measurement: posts under the tag (Instagram) and/or views (TikTok). */
    postsCount: bigint("posts_count", { mode: "number" }),
    viewsCount: bigint("views_count", { mode: "number" }),
    measuredAt: timestamp("measured_at", { withTimezone: true }),
    /** Where the numbers come from, e.g. "TikTok Creative Center PL" or "IG search". */
    source: text("source"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique("social_hashtags_tag_platform").on(t.tag, t.platform)],
);
