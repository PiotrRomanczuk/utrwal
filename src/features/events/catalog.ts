import { z } from "zod";
import { GAME_SLUGS } from "@/features/games/catalog";

const count = z.number().int().min(0).max(500);

/** Events a student's browser may report, each with its own small props shape. Nothing free-form. */
export const studentEventProps = {
  session_start: z.object({ device: z.enum(["mobile", "desktop"]) }),
  lesson_opened: z.object({}),
  game_started: z.object({ game: z.enum(GAME_SLUGS), isReview: z.boolean() }),
  round_finished: z.object({ game: z.enum(GAME_SLUGS), isReview: z.boolean(), score: count, total: count, seconds: count.max(7200) }),
  /** Timed games: one answered question and how long it took. */
  item_timed: z.object({ game: z.enum(GAME_SLUGS), exerciseId: z.uuid(), seconds: count.max(7200), isCorrect: z.boolean() }),
  round_abandoned: z.object({ game: z.enum(GAME_SLUGS), isReview: z.boolean(), answered: count }),
  review_completed: z.object({}),
  audio_played: z.object({ where: z.enum(["vocab", "phrase", "example", "verb", "flashcard", "dictation"]) }),
} as const;

export type StudentEventName = keyof typeof studentEventProps;
export type StudentEventProps<N extends StudentEventName> = z.infer<(typeof studentEventProps)[N]>;

export const STUDENT_EVENT_NAMES = Object.keys(studentEventProps) as StudentEventName[];

/** Recorded on the server only, where the action happens. */
export type ServerEventName =
  | "task_toggled"
  | "teacher_login"
  | "teacher_login_failed"
  | "lesson_published"
  | "lesson_unpublished"
  | "lesson_imported"
  | "report_copied"
  | "placement_finished";

export function parseStudentEvent(name: string, props: unknown): { name: StudentEventName; props: Record<string, unknown> } | null {
  if (!(STUDENT_EVENT_NAMES as string[]).includes(name)) return null;
  const parsed = studentEventProps[name as StudentEventName].safeParse(props);
  return parsed.success ? { name: name as StudentEventName, props: parsed.data } : null;
}
