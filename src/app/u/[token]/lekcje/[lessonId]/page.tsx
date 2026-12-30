import { notFound } from "next/navigation";
import { getLessonItems, getLessonTasks, getPracticeExercises, getPublishedLesson, getStudentByToken } from "@/db/queries/student";
import { BackHeader } from "@/features/student/headers";
import { TrackOnMount } from "@/features/events/tracking";
import { LessonView } from "@/features/student/lesson-view";
import { toTaskList } from "@/features/student/task-rows";

const UUID = /^[0-9a-f-]{36}$/i;

export default async function LessonPage({ params }: PageProps<"/u/[token]/lekcje/[lessonId]">) {
  const { token, lessonId } = await params;
  const student = await getStudentByToken(token);
  if (!student || !UUID.test(lessonId)) notFound();
  // Published only: drafts are previewed by the teacher at /teacher/lessons/<id>/podglad.
  const lesson = await getPublishedLesson(student.id, lessonId);
  if (!lesson) notFound();

  const [items, tasks, exercises] = await Promise.all([
    getLessonItems(lesson.id),
    getLessonTasks(lesson.id),
    getPracticeExercises(student.id, lesson.id),
  ]);

  return (
    <>
      <BackHeader href={`/u/${token}`} label="Strona główna" />
      <TrackOnMount name="lesson_opened" props={{}} lessonId={lesson.id} />
      <LessonView token={token} lesson={lesson} items={items} tasks={toTaskList(tasks)} exerciseCount={exercises.length} />
    </>
  );
}
