import { isGameSlug } from "@/features/games/catalog";
import type { Task } from "./task-list";

type TaskRecord = { id: string; lessonId: string; text: string; game: string | null; doneAt: Date | null; answerText: string | null };

/** Database rows to what the task list shows; an unknown game slug just drops the game link. */
export function toTaskList(rows: TaskRecord[]): Task[] {
  return rows.map((row) => ({
    id: row.id,
    lessonId: row.lessonId,
    text: row.text,
    game: row.game && isGameSlug(row.game) ? row.game : null,
    isDone: row.doneAt !== null,
    answer: row.answerText,
  }));
}
