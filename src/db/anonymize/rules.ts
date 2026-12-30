/**
 * What `ops/local/prod-to-local.sh` does with every column of the production copy (LR4 of the
 * 2026-11-17 RODO audit: the copy holds a child's name, dyslexia flag, profile, notes and answers).
 * `anonymize.test.ts` fails when a Drizzle column has no entry here, so a new column cannot reach
 * a laptop unclassified. The SQL is generated from this file: `npm run -s anonymize:sql`.
 */
export type ColumnAction =
  /** Not personal: ids, timestamps, statuses, counters, shared teaching content. */
  | "keep"
  /** `Uczeń N`, N from row_number() over (created_at, id). */
  | "pseudonym"
  /** Fresh random token in the shape of createAccessToken(). */
  | "token"
  | "null"
  /** '' for text, false for boolean, '{}' for jsonb (columns that are NOT NULL). */
  | "empty"
  | "false"
  | "emptyJson"
  /** Free text the teacher wrote with the student in mind: the student's first name becomes the pseudonym. */
  | "scrub"
  | "scrubArray";

/** A column map, or "delete" = every row of the table is removed. */
export type TableRule = Record<string, ColumnAction> | "delete";

export const RULES: Record<string, TableRule> = {
  students: {
    id: "keep",
    first_name: "pseudonym",
    grade: "keep",
    track: "keep",
    access_token: "token",
    banner_text: "null",
    banner_date: "keep",
    next_lesson_date: "keep",
    exam_date: "keep",
    has_dyslexia: "false",
    lesson_weekday: "keep",
    lesson_time: "keep",
    profile: "null",
    is_active: "keep",
    created_at: "keep",
  },
  lessons: {
    id: "keep",
    student_id: "keep",
    lesson_date: "keep",
    title: "scrub",
    notes_md: "scrub",
    corrections: "scrubArray",
    teacher_notes_md: "empty",
    is_published: "keep",
    plan_md: "empty",
    rationale_md: "empty",
    prep_status: "keep",
    prep_report: "null",
    created_at: "keep",
    updated_at: "keep",
  },
  items: {
    id: "keep",
    student_id: "keep",
    lesson_id: "keep",
    kind: "keep",
    en: "keep",
    pl: "keep",
    example: "scrub",
    ipa: "keep",
    past: "keep",
    past_participle: "keep",
    position: "keep",
  },
  exercises: {
    id: "keep",
    lesson_id: "keep",
    type: "keep",
    prompt: "scrub",
    answers: "scrubArray",
    explanation: "scrub",
    context: "scrub",
    options: "scrubArray",
    position: "keep",
  },
  tasks: {
    id: "keep",
    lesson_id: "keep",
    text: "scrub",
    game: "keep",
    done_at: "keep",
    answer_text: "null",
    answered_at: "keep",
    position: "keep",
  },
  attempts: {
    id: "keep",
    student_id: "keep",
    item_id: "keep",
    exercise_id: "keep",
    game: "keep",
    is_correct: "keep",
    answer: "null",
    used_hint: "keep",
    created_at: "keep",
  },
  item_progress: { student_id: "keep", item_id: "keep", box: "keep", due_at: "keep", correct_count: "keep", wrong_count: "keep" },
  events: { id: "keep", occurred_at: "keep", actor: "keep", student_id: "keep", lesson_id: "keep", name: "keep", props: "emptyJson" },
  student_levels: { student_id: "keep", skill: "keep", level: "keep" },
  program_steps: {
    id: "keep",
    student_id: "keep",
    position: "keep",
    title: "scrub",
    grammar: "keep",
    theme: "scrub",
    output: "scrub",
    notes: "empty",
    lesson_id: "keep",
    done_at: "keep",
    created_at: "keep",
  },
  matura_progress: { student_id: "keep", unit_id: "keep", status: "keep", updated_at: "keep" },
  matura_attempts: { id: "keep", student_id: "keep", item_id: "keep", answer: "empty", verdict: "keep", mode: "keep", created_at: "keep" },
  bug_reports: {
    id: "keep",
    reporter: "keep",
    student_id: "keep",
    description: "empty",
    page_path: "keep",
    viewport: "keep",
    user_agent: "empty",
    status: "keep",
    created_at: "keep",
  },
  // Screenshots can show a child's lesson page.
  bug_report_images: "delete",
  // Mailing list of adults from the public pages: addresses, not students. Sends first (it references subscribers).
  newsletter_sends: "delete",
  subscribers: "delete",
};

/** Shared content and counters: nothing in these tables is about a person (see each schema file). */
export const SHARED_TABLES: Record<string, string[]> = {
  matura_units: ["id", "track", "title", "summary", "cheatsheet_md", "position"],
  matura_items: [
    "id", "unit_id", "format", "sheet", "task", "number", "stem", "source_sentence", "keyword", "words",
    "pl_fragment", "accepted", "rejected", "rule", "word_limit", "national_pct", "position",
  ],
  vocab_entries: [
    "id", "headword", "pos", "level", "pl", "examples", "collocations", "family", "source", "exam_count",
    "is_verified", "created_at", "updated_at",
  ],
  newsletter_issues: [
    "id", "week", "status", "subject", "preheader", "content", "scheduled_for", "created_at", "updated_at", "approved_at", "sent_at",
  ],
  // Anonymised at the source (features/social/privacy.ts); nothing links a post to a student.
  social_posts: [
    "id", "status", "format", "theme", "topic", "slides", "caption", "hashtags", "scheduled_at", "platforms", "series",
    "caption_short", "hashtags_short", "production", "video_status", "video_path", "sound_name", "sound_bpm",
    "published_at", "platform", "error", "created_at", "updated_at",
  ],
  social_hashtags: [
    "id", "tag", "platform", "layer", "series", "keywords", "status", "posts_count", "views_count", "measured_at", "source", "notes", "created_at",
  ],
  site_stats: ["day", "event", "detail", "utm_source", "count"],
};

/** All tables with all columns; shared tables are expanded into plain `keep` maps. */
export function allRules(): Record<string, TableRule> {
  const shared = Object.fromEntries(
    Object.entries(SHARED_TABLES).map(([table, columns]) => [table, Object.fromEntries(columns.map((c) => [c, "keep" as const]))]),
  );
  return { ...RULES, ...shared };
}
