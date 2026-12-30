import Link from "next/link";
import { notFound } from "next/navigation";
import { BookOpenCheck } from "lucide-react";
import {
  countDueItems,
  countPracticeItems,
  getPracticeExercises,
  getLessonTasks,
  getPracticeItems,
  getPublishedLessons,
  getSharedVerbs,
  getStudentByToken,
} from "@/db/queries/student";
import { getDailyAnswers } from "@/db/queries/progress";
import { getLastRounds } from "@/db/queries/rounds";
import { isGameSlug } from "@/features/games/catalog";
import { gameStatus } from "@/features/games/picker-status";
import { gamesFor } from "@/features/games/subject";
import { ENGLISH } from "@/features/games/subjects/english";
import { GameRow } from "@/features/games/ui/game-list";
import { countAvailable, scopeCaption } from "@/features/practice/availability";
import { ALL_SCOPE, resolvePracticeScope } from "@/features/practice/scope";
import { ProgressCard } from "@/features/progress/ui/progress-card";
import { BackHeader } from "@/features/student/headers";
import { formatDayMonth } from "@/lib/dates";
import { plural, WORDS } from "@/lib/plural";

function ScopeLink({ href, label, caption, isOn }: { href: string; label: string; caption: string; isOn: boolean }) {
  return (
    <Link
      href={href}
      role="radio"
      aria-checked={isOn}
      className={`flex min-h-11 flex-col justify-center rounded-[7px] border-[1.5px] px-4 py-1 text-[0.9375rem] font-semibold leading-tight ${
        isOn ? "border-ink bg-surface" : "border-transparent"
      }`}
    >
      {label}
      <span className="font-mono text-[0.75rem] font-normal text-ink-2">{caption}</span>
    </Link>
  );
}

export default async function GamePickerPage({ params, searchParams }: PageProps<"/u/[token]/cwiczenia">) {
  const { token } = await params;
  const { lekcja, zakres } = await searchParams;
  const student = await getStudentByToken(token);
  if (!student) notFound();

  const lessons = await getPublishedLessons(student.id);
  // The newest lesson unless the student picks "Wszystko": first rounds are about what was just taught.
  const { lesson, query } = resolvePracticeScope(lessons, { lekcja, zakres });
  const scopeLesson = lesson ?? lessons.at(0);
  // Every count on this page is "due today", the same number the home page shows.
  const [items, exercises, verbs, lessonDue, allDue, lessonTotal, allTotal, rounds, tasks, days] = await Promise.all([
    getPracticeItems(student.id, lesson?.id),
    getPracticeExercises(student.id, lesson?.id),
    getSharedVerbs(),
    scopeLesson ? countDueItems(student.id, scopeLesson.id) : 0,
    countDueItems(student.id),
    scopeLesson ? countPracticeItems(student.id, scopeLesson.id) : 0,
    countPracticeItems(student.id),
    getLastRounds(student.id, lesson?.id),
    lesson ? getLessonTasks(lesson.id) : [],
    getDailyAnswers(student.id),
  ]);
  // Homework tags only make sense inside one lesson: "Wszystko" mixes every lesson's tasks.
  const homework = tasks.flatMap((task) => (task.game && isGameSlug(task.game) ? [{ game: task.game, isDone: task.doneAt !== null }] : []));
  const dueCount = lesson ? lessonDue : allDue;
  const available = countAvailable(items, exercises, verbs, { hasLesson: Boolean(lesson) });
  const hasProgress = days.some((day) => day.good + day.review > 0);
  const base = `/u/${token}/cwiczenia`;

  return (
    <>
      <BackHeader
        href={lesson ? `/u/${token}/lekcje/${lesson.id}` : `/u/${token}`}
        label={lesson ? `Lekcja ${formatDayMonth(lesson.lessonDate)}` : "Strona główna"}
      />
      <main className={`mx-auto flex w-full max-w-[880px] flex-col gap-6 px-5 pb-14 pt-7 ${hasProgress ? "xl:max-w-[1320px]" : ""}`}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-2.5 font-display text-4xl font-extrabold leading-[1.05] tracking-[-0.025em]">
              <BookOpenCheck size={28} className="text-accent" aria-hidden />
              Ćwiczenia
            </h1>
            <div className="mt-1.5 text-ink-2">
              <strong className="font-semibold text-ink">{plural(dueCount, WORDS)}</strong> do powtórki dziś
            </div>
          </div>
          {scopeLesson ? (
            <div role="radiogroup" aria-label="Zakres" className="flex gap-1 rounded-[10px] border border-line bg-sunken p-1">
              <ScopeLink href={`${base}?lekcja=${scopeLesson.id}`} label="Ta lekcja" caption={scopeCaption(lessonDue, lessonTotal)} isOn={Boolean(lesson)} />
              <ScopeLink href={`${base}?zakres=${ALL_SCOPE}`} label="Wszystko" caption={scopeCaption(allDue, allTotal)} isOn={!lesson} />
            </div>
          ) : null}
        </div>
        <div className={hasProgress ? "flex flex-col gap-8 xl:grid xl:grid-cols-[minmax(0,1fr)_400px] xl:items-start xl:gap-10" : undefined}>
          <ul className="flex flex-col border-t border-line stagger-enter" aria-label="Gry">
            {gamesFor(ENGLISH).map((game) => (
              <GameRow
                key={game.slug}
                game={game}
                href={`${base}/${game.slug}${query}`}
                isAvailable={available[game.source] >= game.minItems}
                status={gameStatus(game.slug, rounds, homework)}
              />
            ))}
          </ul>
          {hasProgress ? <ProgressCard days={days} /> : null}
        </div>
      </main>
    </>
  );
}
