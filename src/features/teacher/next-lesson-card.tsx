import { CalendarClock, Check, Circle } from "lucide-react";
import type { NextLessonBrief } from "@/db/queries/next-lesson";
import type { ItemAccuracy } from "@/db/queries/teacher";
import { daysUntilLabel, formatDayMonth, weekdayLong } from "@/lib/dates";
import { plural } from "./activity-summary";
import type { Readiness } from "./readiness";
import { ReadinessStrip } from "./readiness-strip";

const WARM_UP_WORDS = 6;

type Props = { nextLessonDate: string | null; readiness: Readiness | null; brief: NextLessonBrief; accuracy: ItemAccuracy[] };

/** The first thing on a student's page: when the next lesson is, how the homework went, what to revise first. */
export function NextLessonCard({ nextLessonDate, readiness, brief, accuracy }: Props) {
  const upcoming = nextLessonDate && daysUntilLabel(nextLessonDate) !== "minęło" ? nextLessonDate : null;
  const done = brief.homework.filter((task) => task.isDone).length;
  const { minutes, answers, correct, reviews } = brief.sinceLast;
  const warmUp = accuracy.filter((row) => row.wrong > 0).sort((a, b) => b.wrong - a.wrong || a.correct / a.total - b.correct / b.total).slice(0, WARM_UP_WORDS);

  return (
    <section aria-label="Następna lekcja" className="grid gap-x-7 gap-y-5 rounded-lg border-2 border-ink bg-surface p-5 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)_minmax(0,1fr)]">
      {upcoming && readiness ? <ReadinessStrip readiness={readiness} /> : null}
      <div className="flex flex-col gap-1">
        <span className="label-mono">Następna lekcja</span>
        {upcoming ? (
          <>
            <span className="font-display text-2xl font-extrabold leading-tight">
              {weekdayLong(upcoming)} {formatDayMonth(upcoming)}
            </span>
            <span className="flex items-center gap-1.5 text-[0.9375rem] text-ink-2">
              <CalendarClock size={16} aria-hidden />
              {daysUntilLabel(upcoming)}
            </span>
          </>
        ) : (
          <span className="text-[0.9375rem] text-ink-2">Data nieustawiona (Ustawienia ucznia → Stały dzień lekcji).</span>
        )}
        {brief.lastLesson ? (
          <span className="mt-2 text-[0.875rem] text-ink-2">
            Ostatnia: {formatDayMonth(brief.lastLesson.lessonDate)} · {brief.lastLesson.title || "bez tytułu"}
          </span>
        ) : null}
      </div>

      <div className="flex min-w-0 flex-col gap-2">
        <span className="label-mono">
          Praca domowa{brief.homework.length ? ` · ${done}/${brief.homework.length}` : ""}
        </span>
        {brief.homework.length ? (
          <ul className="flex flex-col gap-1.5 text-[0.9375rem]">
            {brief.homework.map((task, index) => (
              <li key={index} className="grid grid-cols-[18px_minmax(0,1fr)] items-start gap-2">
                {task.isDone ? <Check size={16} className="mt-1 text-ok" aria-label="zrobione" /> : <Circle size={14} className="mt-1 text-line-strong" aria-label="niezrobione" />}
                <span className={`leading-snug ${task.isDone ? "text-ink-2" : ""}`}>{task.text}</span>
              </li>
            ))}
          </ul>
        ) : (
          <span className="text-[0.9375rem] text-ink-2">{brief.lastLesson ? "Ostatnia lekcja nie miała zadań." : "Brak opublikowanej lekcji."}</span>
        )}
      </div>

      <div className="flex min-w-0 flex-col gap-3">
        <div className="flex flex-col gap-1">
          <span className="label-mono">Od ostatniej lekcji</span>
          {answers || minutes ? (
            <span className="text-[0.9375rem]">
              {[minutes ? `${minutes} min` : "", plural(answers, "odpowiedź", "odpowiedzi", "odpowiedzi"), `${answers ? Math.round((correct / answers) * 100) : 0}% dobrze`].filter(Boolean).join(" · ")}
              {reviews ? ` · powtórka dnia ×${reviews}` : ""}
            </span>
          ) : (
            <span className="text-[0.9375rem] text-ink-2">{brief.lastLesson ? "Jeszcze nie ćwiczył(a)." : "—"}</span>
          )}
        </div>
        {warmUp.length ? (
          <div className="flex flex-col gap-1.5">
            <span className="label-mono">Na rozgrzewkę</span>
            <div className="flex flex-wrap gap-1.5">
              {warmUp.map((row) => (
                <span key={row.itemId} className="inline-flex gap-1.5 rounded-[6px] bg-rev-soft px-2.5 py-[3px] text-sm">
                  {row.en}
                  <span className="font-mono text-rev">{row.wrong}×</span>
                </span>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
