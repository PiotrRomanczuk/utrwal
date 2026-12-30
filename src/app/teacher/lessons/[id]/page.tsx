import { notFound } from "next/navigation";
import { getLessonForEditor } from "@/db/queries/teacher";
import { toEditorDraft } from "@/features/editor/draft";
import { LessonEditor } from "@/features/editor/lesson-editor";
import { PrepReportView } from "@/features/editor/prep-report-view";
import { formatActivity } from "@/lib/dates";
import { requireTeacher } from "@/lib/session";

const UUID = /^[0-9a-f-]{36}$/i;

export default async function LessonEditorPage({ params }: PageProps<"/teacher/lessons/[id]">) {
  await requireTeacher();
  const { id } = await params;
  const found = UUID.test(id) ? await getLessonForEditor(id) : null;
  if (!found) notFound();
  const { lesson, student } = found;

  return (
    <LessonEditor
      // A new save time remounts the editor with fresh rows from the database.
      key={lesson.updatedAt.toISOString()}
      lessonId={lesson.id}
      student={{ id: student.id, firstName: student.firstName }}
      isPublished={lesson.isPublished}
      savedLabel={`zapisano ${formatActivity(lesson.updatedAt)}`}
      // Drafts are not visible on the student link; the teacher previews them behind the session.
      previewHref={lesson.isPublished ? `/u/${student.accessToken}/lekcje/${lesson.id}` : `/teacher/lessons/${lesson.id}/podglad`}
      initialDraft={toEditorDraft(found)}
      prepPanel={<PrepReportView status={lesson.prepStatus} report={lesson.prepReport} />}
    />
  );
}
