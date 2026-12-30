import { z } from "zod";

/**
 * What a student's browser may stream to the teacher's live view.
 * Coordinates are viewport pixels; the teacher renders the page at the same size.
 */
const px = z.number().int().min(-10_000).max(100_000);
export const MAX_TYPED = 300;
export const MAX_FIELD = 120;

export const snapshotEvent = z.object({
  type: z.literal("snapshot"),
  path: z.string().max(400),
  html: z.string().max(600_000),
  width: z.number().int().min(100).max(10_000),
  height: z.number().int().min(100).max(10_000),
  scrollX: px,
  scrollY: px,
});

export const liveEvent = z.discriminatedUnion("type", [
  z.object({ type: z.literal("hello") }),
  snapshotEvent,
  z.object({ type: z.literal("pointer"), x: px, y: px }),
  z.object({ type: z.literal("click"), x: px, y: px }),
  z.object({ type: z.literal("scroll"), x: px, y: px }),
  // What she is typing right now, so the teacher sees it before the next picture arrives.
  z.object({ type: z.literal("input"), field: z.string().max(MAX_FIELD), value: z.string().max(MAX_TYPED) }),
  // Speech the page just played (dictation, speaker buttons); the teacher can replay it.
  z.object({ type: z.literal("audio"), text: z.string().min(1).max(MAX_TYPED), isSlow: z.boolean() }),
]);

/**
 * Request body ceiling: one snapshot plus the small events around it. The html limit counts characters, the
 * ceiling counts bytes: in UTF-8 a Polish letter is 2 bytes and in JSON every `"` becomes `\"` (2 bytes), so the
 * worst case is 2 bytes per character. Both the route and its Content-Length check use this one constant.
 */
export const MAX_BATCH_BYTES = 2 * 600_000 + 64 * 1024;

export const liveBatch = z.object({
  events: z
    .array(liveEvent)
    .max(60)
    .refine((events) => events.filter((event) => event.type === "snapshot").length <= 1, "Paczka może zawierać najwyżej jeden obraz strony."),
});

export type LiveEvent = z.infer<typeof liveEvent>;
export type SnapshotEvent = z.infer<typeof snapshotEvent>;
export type InputEvent = Extract<LiveEvent, { type: "input" }>;
export type AudioEvent = Extract<LiveEvent, { type: "audio" }>;

/** Sent by the server to the teacher, in addition to the student's own events. */
export type StatusMessage = { type: "status"; isOnline: boolean; lastSeenAt: number | null };
/** A snapshot replayed to a teacher who joins late carries how old it already is. */
export type TeacherSnapshot = SnapshotEvent & { ageMs?: number };
export type TeacherMessage = Exclude<LiveEvent, SnapshotEvent> | TeacherSnapshot | StatusMessage;

/** A student is "online" when a heartbeat or event arrived this recently. */
export const ONLINE_WINDOW_MS = 12_000;
/** Student polls this often while nobody watches; events flush this often while watched. */
export const IDLE_HEARTBEAT_MS = 4_000;
export const FLUSH_MS = 250;
/** While watched, the picture is re-taken at least this often, so its age on the teacher side means lag. */
export const SNAPSHOT_REFRESH_MS = 1_500;
/** The teacher sees "Obraz sprzed N s" once the picture is older than this. */
export const STALE_AFTER_MS = 2_000;
