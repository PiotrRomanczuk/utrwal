import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { TRACK_IDS } from "../features/levels/levels";
import type { PrepReport } from "../features/lessons/prep-report";
import type { Production } from "../features/social/plan-schema";

export const itemKind = pgEnum("item_kind", ["word", "idiom", "irregular_verb"]);
export const exerciseType = pgEnum("exercise_type", ["gap", "fix", "tfni", "mc", "sort", "order"]);
export const eventActor = pgEnum("event_actor", ["student", "teacher"]);
/** Reel production: todo → recorded (voice-over, by hand) or rendered (Remotion) → ready to publish. */
export const videoStatus = pgEnum("video_status", ["todo", "recorded", "rendered", "ready"]);
export const socialStatus = pgEnum("social_status", ["draft", "approved", "published", "rejected", "failed"]);
/** Exam track: what format the student practises and for which date (exam_date). */
export const trackEnum = pgEnum("track", TRACK_IDS);
/** Nightly lesson preparation: none → generating → ready / failed. */
export const prepStatus = pgEnum("prep_status", ["none", "generating", "ready", "failed"]);

export const students = pgTable("students", {
  id: uuid("id").primaryKey().defaultRandom(),
  firstName: text("first_name").notNull(),
  grade: text("grade").notNull().default(""),
  track: trackEnum("track").notNull().default("general"),
  accessToken: text("access_token").notNull().unique(),
  bannerText: text("banner_text"),
  bannerDate: date("banner_date"),
  nextLessonDate: date("next_lesson_date"),
  /** Target date of the track's exam (the matura book needs it); dyslexia turns on CKE's spelling-tolerant marking. */
  examDate: date("exam_date"),
  hasDyslexia: boolean("has_dyslexia").notNull().default(false),
  /** Regular lesson day, 0 = Sunday … 6 = Saturday, and local start time "18:30"; the next lesson date follows from them. */
  lessonWeekday: smallint("lesson_weekday"),
  lessonTime: text("lesson_time"),
  /** Teacher-only profile for lesson preparation (interests, recurring errors…); never shown to the student. */
  profile: jsonb("profile").$type<Record<string, unknown>>(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const lessons = pgTable(
  "lessons",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    lessonDate: date("lesson_date").notNull(),
    title: text("title").notNull().default(""),
    notesMd: text("notes_md").notNull().default(""),
    corrections: text("corrections").array().notNull().default([]),
    teacherNotesMd: text("teacher_notes_md").notNull().default(""),
    isPublished: boolean("is_published").notNull().default(false),
    /** Teacher-only 60-minute plan and why this lesson looks the way it does (program step, real errors used). */
    planMd: text("plan_md").notNull().default(""),
    rationaleMd: text("rationale_md").notNull().default(""),
    prepStatus: prepStatus("prep_status").notNull().default("none"),
    /** Checks A–D of the nightly preparation; see features/lessons/prep-report.ts. */
    prepReport: jsonb("prep_report").$type<PrepReport>(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("lessons_student_idx").on(t.studentId, t.lessonDate)],
);

export const items = pgTable(
  "items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // null student = shared deck available to every student
    studentId: uuid("student_id").references(() => students.id, { onDelete: "cascade" }),
    lessonId: uuid("lesson_id").references(() => lessons.id, { onDelete: "cascade" }),
    kind: itemKind("kind").notNull(),
    en: text("en").notNull(),
    pl: text("pl").notNull(),
    example: text("example"),
    ipa: text("ipa"),
    past: text("past"),
    pastParticiple: text("past_participle"),
    position: integer("position").notNull().default(0),
  },
  (t) => [index("items_lesson_idx").on(t.lessonId), index("items_student_idx").on(t.studentId)],
);

export const exercises = pgTable(
  "exercises",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    lessonId: uuid("lesson_id")
      .notNull()
      .references(() => lessons.id, { onDelete: "cascade" }),
    type: exerciseType("type").notNull(),
    prompt: text("prompt").notNull(),
    answers: text("answers").array().notNull(),
    explanation: text("explanation").notNull().default(""),
    /** Reading text a "tfni" statement or an "mc" question is about, or the question of a "sort" board; rows that belong together repeat it. */
    context: text("context"),
    /** "mc": the four choices in paper order, answered by letter (A–D). "sort": the groups, answered by name. */
    options: text("options").array().notNull().default([]),
    position: integer("position").notNull().default(0),
  },
  (t) => [index("exercises_lesson_idx").on(t.lessonId)],
);

export const tasks = pgTable(
  "tasks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    lessonId: uuid("lesson_id")
      .notNull()
      .references(() => lessons.id, { onDelete: "cascade" }),
    text: text("text").notNull(),
    /** Game slug: the task links to that game on its lesson and ticks itself after a finished round. */
    game: text("game"),
    doneAt: timestamp("done_at", { withTimezone: true }),
    /** The student's written answer to a task without a game; sending it also ticks the task. */
    answerText: text("answer_text"),
    answeredAt: timestamp("answered_at", { withTimezone: true }),
    position: integer("position").notNull().default(0),
  },
  (t) => [index("tasks_lesson_idx").on(t.lessonId)],
);

export const attempts = pgTable(
  "attempts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    itemId: uuid("item_id").references(() => items.id, { onDelete: "cascade" }),
    exerciseId: uuid("exercise_id").references(() => exercises.id, { onDelete: "cascade" }),
    game: text("game").notNull(),
    isCorrect: boolean("is_correct").notNull(),
    answer: text("answer"),
    /** The student opened the hint before answering; a hinted correct answer does not move the Leitner box. */
    usedHint: boolean("used_hint").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("attempts_student_idx").on(t.studentId, t.createdAt)],
);

export const itemProgress = pgTable(
  "item_progress",
  {
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    itemId: uuid("item_id")
      .notNull()
      .references(() => items.id, { onDelete: "cascade" }),
    box: integer("box").notNull().default(1),
    dueAt: timestamp("due_at", { withTimezone: true }).notNull().defaultNow(),
    correctCount: integer("correct_count").notNull().default(0),
    wrongCount: integer("wrong_count").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.studentId, t.itemId] })],
);

/** Product activity (what students and the teacher did), kept 12 months; errors go to logs, not here. */
export const events = pgTable(
  "events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull().defaultNow(),
    actor: eventActor("actor").notNull(),
    studentId: uuid("student_id").references(() => students.id, { onDelete: "cascade" }),
    lessonId: uuid("lesson_id").references(() => lessons.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    props: jsonb("props").$type<Record<string, unknown>>().notNull().default({}),
  },
  (t) => [index("events_student_idx").on(t.studentId, t.occurredAt), index("events_name_idx").on(t.name, t.occurredAt)],
);

/**
 * Social media posts made from lesson material. Content is anonymised and generalised before it
 * gets here (see features/social/privacy.ts); nothing links a post to a student.
 */
export const socialPosts = pgTable(
  "social_posts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    status: socialStatus("status").notNull().default("draft"),
    format: text("format").notNull(),
    /** Slide colour scheme: "light" or "dark" (tokens in features/social/slide-tokens.ts). */
    theme: text("theme").notNull().default("light"),
    topic: text("topic").notNull(),
    slides: jsonb("slides").$type<unknown[]>().notNull(),
    caption: text("caption").notNull(),
    hashtags: text("hashtags").array().notNull().default([]),
    /** Publish at or after this moment; set when the teacher approves, or by the content plan for a planned draft. */
    scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
    /** Where it goes (features/social/plan-schema.ts PLATFORMS); only Instagram is published automatically. */
    platforms: text("platforms").array().notNull().default(["instagram"]),
    /** Content-plan series (SERIES), null for generated posts. */
    series: text("series"),
    /** Short caption for TikTok. */
    captionShort: text("caption_short"),
    /** TikTok hashtags (layered pick from social_hashtags, platform "tiktok"). */
    hashtagsShort: text("hashtags_short").array().notNull().default([]),
    /** How a reel is made: Remotion template + props, or shot + voice-over. */
    production: jsonb("production").$type<Production>(),
    /** Reel only: where the video stands and the rendered file (video/out/plan/…, relative to the repo). */
    videoStatus: videoStatus("video_status"),
    videoPath: text("video_path"),
    /** Sound picked for the reel (added in the app at publish); its BPM sets the Remotion tempo (features/social/tempo.ts). */
    soundName: text("sound_name"),
    soundBpm: smallint("sound_bpm"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    /** Platform ids and permalinks after publishing, e.g. { instagram: { id, permalink } }. */
    platform: jsonb("platform").$type<Record<string, unknown>>().notNull().default({}),
    error: text("error"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("social_posts_status_idx").on(t.status, t.scheduledAt)],
);
