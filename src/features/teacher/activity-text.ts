import { findGame, isGameSlug } from "@/features/games/catalog";
import { formatDayMonth } from "@/lib/dates";
import { foldRepeats, summarizeDay } from "./activity-summary";

export type ActivityEvent = {
  occurredAt: Date;
  name: string;
  props: Record<string, unknown>;
  lessonDate: string | null;
};

export type ActivityLine = { time: string; text: string; tone: "visit" | "practice" | "done" | "teacher" };
/** `summary` is the one-line view of the day; `lines` are the details, repeats folded. */
export type ActivityDay = { day: string; summary: string; lines: ActivityLine[] };

const TIME_ZONE = "Europe/Warsaw";
const AUDIO_PLACES: Record<string, string> = {
  vocab: "słówko",
  phrase: "wyrażenie",
  example: "przykład",
  verb: "czasownik",
  flashcard: "fiszka",
  dictation: "dyktando",
};

function gameName(value: unknown): string {
  return typeof value === "string" && isGameSlug(value) ? findGame(value).name : "Gra";
}

/** "po 1 odpowiedzi", "po 3 odpowiedziach" (locative, unlike the ANSWERS plural). */
function afterAnswers(count: number): string {
  return count === 1 ? "po 1 odpowiedzi" : `po ${count} odpowiedziach`;
}

function minutes(seconds: unknown): string {
  const value = typeof seconds === "number" ? seconds : 0;
  return value < 60 ? `${value} s` : `${Math.round(value / 60)} min`;
}

/** One readable line per event; null for events the timeline leaves out (round starts, teacher logins). */
export function describeEvent({ name, props, lessonDate }: ActivityEvent): Omit<ActivityLine, "time"> | null {
  const lesson = lessonDate ? `lekcja ${formatDayMonth(lessonDate)}` : "lekcja";
  const review = props.isReview ? " · powtórka dnia" : "";
  switch (name) {
    case "session_start":
      return { text: `Wejście na stronę · ${props.device === "mobile" ? "telefon" : "komputer"}`, tone: "visit" };
    case "lesson_opened":
      return { text: `Otwarta ${lesson}`, tone: "visit" };
    case "round_finished":
      return { text: `${gameName(props.game)}: ${props.score}/${props.total} · ${minutes(props.seconds)}${review}`, tone: "practice" };
    case "round_abandoned":
      return { text: `${gameName(props.game)}: przerwane ${afterAnswers(Number(props.answered))}${review}`, tone: "practice" };
    case "review_completed":
      return { text: "Powtórka dnia ukończona", tone: "done" };
    case "audio_played":
      return { text: `Odsłuch: ${AUDIO_PLACES[String(props.where)] ?? "nagranie"}`, tone: "practice" };
    case "task_toggled":
      return { text: `Praca domowa (${lesson}): ${props.isDone ? (props.via === "game" ? "zadanie zrobione grą" : "zadanie zrobione") : "odznaczone zadanie"}`, tone: "done" };
    case "lesson_published":
      return { text: `Opublikowano ${lesson}`, tone: "teacher" };
    case "lesson_imported":
      return { text: `Zaimportowano szkic: ${lesson}`, tone: "teacher" };
    case "report_copied":
      return { text: `Raport dla rodzica ${props.via === "mail" ? "otwarty w poczcie" : "skopiowany"}`, tone: "teacher" };
    default:
      return null;
  }
}

/** Newest day first; within a day oldest first, with runs of audio plays folded into one line. */
export function buildTimeline(events: readonly ActivityEvent[]): ActivityDay[] {
  const dayOf = new Intl.DateTimeFormat("sv-SE", { timeZone: TIME_ZONE });
  const timeOf = new Intl.DateTimeFormat("pl-PL", { hour: "2-digit", minute: "2-digit", timeZone: TIME_ZONE });
  const days = new Map<string, ActivityLine[]>();
  const dayEvents = new Map<string, ActivityEvent[]>();
  const sorted = [...events].sort((a, b) => a.occurredAt.getTime() - b.occurredAt.getTime());
  for (const event of sorted) {
    const day = dayOf.format(event.occurredAt);
    dayEvents.set(day, [...(dayEvents.get(day) ?? []), event]);
    const line = describeEvent(event);
    if (!line) continue;
    const lines = days.get(day) ?? [];
    const previous = lines.at(-1);
    if (event.name === "audio_played" && previous?.text.startsWith("Odsłuch")) {
      const count = Number(previous.text.match(/×(\d+)/)?.[1] ?? 1) + 1;
      previous.text = `Odsłuchy ×${count}`;
    } else {
      lines.push({ time: timeOf.format(event.occurredAt), ...line });
    }
    days.set(day, lines);
  }
  return [...days.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([day, lines]) => ({ day, summary: summarizeDay(dayEvents.get(day) ?? []), lines: foldRepeats(lines) }));
}
