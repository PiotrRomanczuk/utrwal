import { findGame, isGameSlug } from "@/features/games/catalog";
import type { ActivityEvent, ActivityLine } from "./activity-text";

/** Polish count forms: 1 wejście, 2–4 wejścia, 5+ wejść (12–14 always the last form). */
export function plural(count: number, one: string, few: string, many: string): string {
  const tens = count % 100;
  const units = count % 10;
  if (count === 1) return `${count} ${one}`;
  if (units >= 2 && units <= 4 && (tens < 12 || tens > 14)) return `${count} ${few}`;
  return `${count} ${many}`;
}

/**
 * One line for a day, e.g. "2 wejścia · 14 min ćwiczeń · Quiz 7/10, Dyktando 4/5 · odsłuchy 12 · praca domowa: 2 zadania".
 * Teacher-side events (imports, published lessons) are listed last so the student's day reads first.
 */
export function summarizeDay(events: readonly ActivityEvent[]): string {
  const visits = events.filter((event) => event.name === "session_start").length;
  const rounds = events.filter((event) => event.name === "round_finished");
  const seconds = rounds.reduce((sum, event) => sum + (typeof event.props.seconds === "number" ? event.props.seconds : 0), 0);
  const audio = events.filter((event) => event.name === "audio_played").length;
  const tasksDone = events.filter((event) => event.name === "task_toggled" && event.props.isDone).length;
  const reviews = events.filter((event) => event.name === "review_completed").length;
  const teacher = events.filter((event) => ["lesson_published", "lesson_imported", "report_copied"].includes(event.name)).length;

  const scores = new Map<string, { score: number; total: number }>();
  for (const { props } of rounds) {
    const name = typeof props.game === "string" && isGameSlug(props.game) ? findGame(props.game).name : "Gra";
    const sum = scores.get(name) ?? { score: 0, total: 0 };
    scores.set(name, { score: sum.score + Number(props.score ?? 0), total: sum.total + Number(props.total ?? 0) });
  }

  const parts = [
    visits ? plural(visits, "wejście", "wejścia", "wejść") : "",
    seconds >= 60 ? `${Math.round(seconds / 60)} min ćwiczeń` : rounds.length ? "<1 min ćwiczeń" : "",
    [...scores.entries()].map(([name, { score, total }]) => `${name} ${score}/${total}`).join(", "),
    reviews ? "powtórka dnia ✓" : "",
    audio ? `odsłuchy ${audio}` : "",
    tasksDone ? `praca domowa: ${plural(tasksDone, "zadanie", "zadania", "zadań")}` : "",
    teacher ? `nauczyciel: ${plural(teacher, "zdarzenie", "zdarzenia", "zdarzeń")}` : "",
  ];
  return parts.filter(Boolean).join(" · ") || "tylko przeglądanie";
}

/** Consecutive identical lines become one with a count, e.g. five "Otwarta lekcja 14.10" in a row → "… ×5". */
export function foldRepeats(lines: readonly ActivityLine[]): ActivityLine[] {
  const out: ActivityLine[] = [];
  let run = 1;
  for (const line of lines) {
    const previous = out.at(-1);
    const base = previous?.text.replace(/ ×\d+$/, "");
    if (previous && base === line.text) {
      run += 1;
      previous.text = `${base} ×${run}`;
    } else {
      run = 1;
      out.push({ ...line });
    }
  }
  return out;
}
