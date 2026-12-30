import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { Eye, GraduationCap, Plus } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge } from "@/components/ui/status-badge";
import { getRecentActivity } from "@/db/queries/activity";
import { getWeeklyReportData } from "@/db/queries/report";
import { getStudentLevels } from "@/db/queries/levels";
import { getNextLessonBrief, getUpcomingLesson } from "@/db/queries/next-lesson";
import { listProgramSteps } from "@/db/queries/program";
import { getItemAccuracy, getStudent, listLessons, listTaskAnswers } from "@/db/queries/teacher";
import { hasMaturaBook, levelSummary, trackLabel } from "@/features/levels/levels";
import { createLesson } from "@/features/lessons/actions";
import { buildTimeline } from "@/features/teacher/activity-text";
import { ActivityTimeline } from "@/features/teacher/activity-timeline";
import { ParentReport } from "@/features/teacher/parent-report";
import { composeParentReport } from "@/features/teacher/parent-report-text";
import { NextLessonCard } from "@/features/teacher/next-lesson-card";
import { lessonReadiness } from "@/features/teacher/readiness";
import { ProgramSection } from "@/features/program/program-section";
import { ProgressPanel } from "@/features/teacher/progress-panel";
import { TaskAnswers } from "@/features/teacher/task-answers";
import { SecretLink } from "@/features/teacher/secret-link";
import { StudentSettings } from "@/features/teacher/student-settings";
import { addDays, formatFullDate, todayIso } from "@/lib/dates";
import { upcomingLessonDate } from "@/lib/next-lesson-date";
import { requireTeacher } from "@/lib/session";

const UUID = /^[0-9a-f-]{36}$/i;

export default async function TeacherStudentPage({ params }: PageProps<"/teacher/students/[id]">) {
  await requireTeacher();
  const { id } = await params;
  const student = UUID.test(id) ? await getStudent(id) : null;
  if (!student) notFound();

  const today = todayIso();
  const upcoming = upcomingLessonDate(student);
  const [lessons, requestHeaders, reportData, activity, levels, brief, accuracy, steps, upcomingLesson, taskAnswers] = await Promise.all([
    listLessons(student.id),
    headers(),
    getWeeklyReportData(student.id, addDays(today, -6), today),
    getRecentActivity(student.id),
    getStudentLevels(student.id),
    getNextLessonBrief(student.id),
    getItemAccuracy(student.id),
    listProgramSteps(student.id),
    upcoming ? getUpcomingLesson(student.id, upcoming) : null,
    listTaskAnswers(student.id),
  ]);
  const readiness = upcoming ? lessonReadiness(upcoming, upcomingLesson) : null;
  const report = reportData ? composeParentReport(reportData) : null;
  const host = requestHeaders.get("host") ?? "";
  const protocol = host.startsWith("localhost") ? "http" : "https";

  return (
    <main className="flex max-w-[1000px] flex-col gap-7 px-5 pb-14 pt-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-extrabold leading-[1.05] tracking-[-0.025em]">{student.firstName}</h1>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {[student.grade, levelSummary(levels), student.track === "general" ? "" : trackLabel(student.track)].filter(Boolean).map((chip) => (
              <span key={chip} className="rounded-full border border-line-strong px-2.5 py-0.5 text-[0.8125rem]">
                {chip}
              </span>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {hasMaturaBook(student) ? (
            <Link href={`/teacher/students/${student.id}/matura`} className={buttonClass("secondary", "panel")}>
              <GraduationCap size={18} aria-hidden />
              Matura
            </Link>
          ) : null}
          <SecretLink studentId={student.id} url={`${protocol}://${host}/u/${student.accessToken}`} />
          <Link href={`/teacher/students/${student.id}/live`} className={buttonClass("secondary", "panel")}>
            <Eye size={18} aria-hidden />
            Podgląd na żywo
          </Link>
          <form action={createLesson.bind(null, student.id)}>
            <button type="submit" className={buttonClass("primary", "panel")}>
              <Plus size={18} aria-hidden />
              Nowa lekcja
            </button>
          </form>
        </div>
      </div>
      <NextLessonCard nextLessonDate={upcoming} readiness={readiness} brief={brief} accuracy={accuracy} />
      <div className="flex flex-wrap items-start gap-7">
        <section className="min-w-0 flex-[3_1_420px]">
          <h2 className="section-title text-xl">Lekcje</h2>
          {lessons.length ? (
            lessons.map((lesson) => (
              <Link
                key={lesson.id}
                href={`/teacher/lessons/${lesson.id}`}
                className="grid min-h-14 grid-cols-[88px_minmax(0,1fr)_auto] items-center gap-3 border-b border-line py-2.5"
              >
                <span className="font-mono text-[0.8125rem] text-ink-2">{formatFullDate(lesson.lessonDate)}</span>
                <span className="leading-[1.35]">{lesson.title || "Bez tytułu"}</span>
                <StatusBadge status={lesson.isPublished ? "published" : "draft"} />
              </Link>
            ))
          ) : (
            <div className="pt-4">
              <EmptyState title="Nie ma jeszcze lekcji" text="Dodaj pierwszą przyciskiem „Nowa lekcja”." />
            </div>
          )}
        </section>
        <ProgressPanel studentId={student.id} accuracy={accuracy} />
      </div>
      <ProgramSection studentId={student.id} steps={steps} lessons={lessons} />
      <TaskAnswers answers={taskAnswers} />
      <ActivityTimeline days={buildTimeline(activity)} />
      {report ? <ParentReport studentId={student.id} subject={report.subject} initialBody={report.body} /> : null}
      <StudentSettings student={student} levels={levels} />
    </main>
  );
}
