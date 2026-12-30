"use server";

import { and, desc, eq, gt, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db/client";
import { events, lessons } from "@/db/schema";
import { getStudentByToken } from "@/db/queries/student";
import { isDemoToken } from "@/lib/demo";
import { requireTeacher } from "@/lib/session";
import { completeGameTasks } from "@/features/practice/complete-tasks";
import { parseStudentEvent, studentEventProps } from "./catalog";
import { recordEvent } from "./record";

const SESSION_GAP_MINUTES = 30;

async function ownsPublishedLesson(studentId: string, lessonId: string): Promise<boolean> {
  const [row] = await db
    .select({ id: lessons.id })
    .from(lessons)
    .where(and(eq(lessons.id, lessonId), eq(lessons.studentId, studentId), eq(lessons.isPublished, true)));
  return Boolean(row);
}

async function hasRecentSession(studentId: string): Promise<boolean> {
  const [row] = await db
    .select({ id: events.id })
    .from(events)
    .where(
      and(
        eq(events.studentId, studentId),
        eq(events.name, "session_start"),
        gt(events.occurredAt, sql`now() - make_interval(mins => ${SESSION_GAP_MINUTES})`),
      ),
    )
    .orderBy(desc(events.occurredAt))
    .limit(1);
  return Boolean(row);
}

/** Fire-and-forget activity from a student page; the secret token is the only credential. */
export async function trackStudentEvent(token: string, name: string, props: unknown, lessonId?: string): Promise<void> {
  if (isDemoToken(token)) return;
  const event = parseStudentEvent(name, props);
  if (!event) return;
  const student = await getStudentByToken(token);
  if (!student) return;
  if (event.name === "session_start" && (await hasRecentSession(student.id))) return;
  const lesson = lessonId && z.uuid().safeParse(lessonId).success && (await ownsPublishedLesson(student.id, lessonId)) ? lessonId : null;
  await recordEvent({ actor: "student", name: event.name, studentId: student.id, lessonId: lesson, props: event.props });
  if (event.name === "round_finished" && lesson) {
    const round = studentEventProps.round_finished.parse(event.props);
    if (!round.isReview && round.total > 0) await completeGameTasks({ studentId: student.id, lessonId: lesson, game: round.game });
  }
}

/** The teacher copied or mailed the weekly parent report. */
export async function trackReportSent(studentId: string, via: "copy" | "mail"): Promise<void> {
  await requireTeacher();
  if (!z.uuid().safeParse(studentId).success || !["copy", "mail"].includes(via)) return;
  await recordEvent({ actor: "teacher", name: "report_copied", studentId, props: { via } });
}
