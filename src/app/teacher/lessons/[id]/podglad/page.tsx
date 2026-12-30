import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLessonForEditor } from "@/db/queries/teacher";
import { BackHeader } from "@/features/student/headers";
import { LessonView } from "@/features/student/lesson-view";
import { toTaskList } from "@/features/student/task-rows";
import { requireTeacher } from "@/lib/session";

const UUID = /^[0-9a-f-]{36}$/i;

export const metadata: Metadata = { title: "Podgląd lekcji", robots: { index: false, follow: false } };

/** Teacher-only: the lesson exactly as the student will see it, drafts included. Nothing here is saved. */
export default async function LessonPreviewPage({ params }: PageProps<"/teacher/lessons/[id]/podglad">) {
  await requireTeacher();
  const { id } = await params;
  const found = UUID.test(id) ? await getLessonForEditor(id) : null;
  if (!found) notFound();
  const { lesson, student, items, exercises, tasks } = found;

  return (
    <>
      <BackHeader href={`/teacher/lessons/${lesson.id}`} label="Wróć do edytora" />
      <p role="note" className="border-b border-line bg-hl px-5 py-2 text-center text-[0.875rem] font-semibold text-hl-ink">
        Podgląd {lesson.isPublished ? "opublikowanej lekcji" : "szkicu"} · tak zobaczy to {student.firstName} · nic się tu nie zapisuje
      </p>
      <LessonView token={student.accessToken} lesson={lesson} items={items} tasks={toTaskList(tasks)} exerciseCount={exercises.length} isPreview />
    </>
  );
}
