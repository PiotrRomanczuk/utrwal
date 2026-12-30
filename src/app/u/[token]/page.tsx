import { notFound } from "next/navigation";
import { EmptyState } from "@/components/ui/empty-state";
import { getStudentLevels } from "@/db/queries/levels";
import {
  countDueItems,
  getPracticeStreak,
  getLessonItems,
  getLessonTasks,
  getPublishedLessons,
  getStudentByToken,
} from "@/db/queries/student";
import { HomeHeader } from "@/features/student/headers";
import { DateBanner, LatestLessonCard, LessonLinks, PracticeCard } from "@/features/student/home-sections";
import { InstallHint } from "@/features/student/install-hint";
import { hasMaturaBook } from "@/features/levels/levels";
import { MaturaCard } from "@/features/matura/ui/matura-card";
import { needsPlacement, PlacementCard } from "@/features/placement/ui/placement-card";
import { TaskList } from "@/features/student/task-list";
import { taskListTitle, todayLesson } from "@/features/student/today-lesson";
import { TodayLessonCard } from "@/features/student/today-lesson-card";
import { toTaskList } from "@/features/student/task-rows";
import { daysUntil, formatDayMonth, formatLongDate, todayIso, weekdayLong } from "@/lib/dates";
import { upcomingLessonDate } from "@/lib/next-lesson-date";

export default async function StudentHomePage({ params }: PageProps<"/u/[token]">) {
  const { token } = await params;
  const student = await getStudentByToken(token);
  if (!student) notFound();

  const lessons = await getPublishedLessons(student.id);
  const latest = lessons.at(0);
  const [tasks, items, dueCount, streak, levels] = await Promise.all([
    latest ? getLessonTasks(latest.id) : [],
    latest ? getLessonItems(latest.id) : [],
    countDueItems(student.id),
    getPracticeStreak(student.id, todayIso()),
    getStudentLevels(student.id),
  ]);
  const base = `/u/${token}`;
  // Dates the teacher has not updated yet must not show as upcoming once they have passed.
  const isUpcoming = (isoDate: string | null) => isoDate === null || daysUntil(isoDate) >= 0;
  // A moved lesson date wins, otherwise the regular weekday (same rule as the teacher panel).
  const nextLessonDate = upcomingLessonDate(student);
  const today = todayLesson(lessons, nextLessonDate, todayIso());

  return (
    <>
      <HomeHeader name={student.firstName} grade={student.grade} />
      {student.bannerText && isUpcoming(student.bannerDate) ? <DateBanner text={student.bannerText} isoDate={student.bannerDate} /> : null}
      <main className="stagger-enter mx-auto flex w-full max-w-[1120px] flex-col gap-7 px-5 pb-14 pt-7">
        <div>
          <div className="label-mono text-[0.8125rem]">{formatLongDate(todayIso())}</div>
          <h1 className="mt-1 font-display text-display font-extrabold tracking-[-0.025em]">Cześć, {student.firstName}.</h1>
        </div>
        {today ? (
          <TodayLessonCard
            title={today.kind === "ready" ? today.lesson.title : null}
            href={today.kind === "ready" ? `${base}/lekcje/${today.lesson.id}` : null}
            lessonTime={student.lessonTime}
          />
        ) : null}
        {needsPlacement(levels) ? <PlacementCard href={`${base}/test`} /> : null}
        {hasMaturaBook(student) ? <MaturaCard examDate={student.examDate} href={`${base}/matura`} /> : null}
        {latest ? (
          <div className="flex flex-wrap items-start gap-7">
            <div className="flex min-w-0 flex-[2_1_560px] flex-col gap-7">
              {tasks.length ? (
                <div>
                  <TaskList token={token} tasks={toTaskList(tasks)} title={taskListTitle(today, latest.id)} />
                  {nextLessonDate && today === null ? (
                    <div className="mt-2.5 text-sm text-ink-2">
                      Następna lekcja: {weekdayLong(nextLessonDate).toLowerCase()} {formatDayMonth(nextLessonDate)}
                    </div>
                  ) : null}
                </div>
              ) : null}
              {today?.kind === "ready" && today.lesson.id === latest.id ? null : (
                <LatestLessonCard
                  lesson={latest}
                  href={`${base}/lekcje/${latest.id}`}
                  words={items.filter((item) => item.kind === "word").length}
                  idioms={items.filter((item) => item.kind === "idiom").length}
                />
              )}
            </div>
            <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-7">
              <PracticeCard dueCount={dueCount} streak={streak} reviewHref={`${base}/powtorka`} pickerHref={`${base}/cwiczenia`} />
              <LessonLinks lessons={lessons} base={base} />
            </aside>
          </div>
        ) : (
          <EmptyState title="Jeszcze nie ma notatek" text="Pierwsza lekcja pojawi się tutaj, gdy nauczyciel ją opublikuje." />
        )}
        <InstallHint />
      </main>
    </>
  );
}
