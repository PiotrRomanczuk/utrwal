type Dated = { id: string; lessonDate: string };

/**
 * What the start page shows on a lesson day: the published lesson dated today (so the student
 * goes straight in), "waiting" when today is the lesson day but nothing is published yet, or null.
 */
export type TodayLesson<T extends Dated> = { kind: "ready"; lesson: T } | { kind: "waiting" } | null;

export function todayLesson<T extends Dated>(lessons: T[], upcomingDate: string | null, today: string): TodayLesson<T> {
  const lesson = lessons.find((entry) => entry.lessonDate === today);
  if (lesson) return { kind: "ready", lesson };
  return upcomingDate === today ? { kind: "waiting" } : null;
}

/** Tasks belong to today's lesson: say so, so the student doesn't wonder whether to do them now or next week. */
export function taskListTitle(today: TodayLesson<Dated>, taskLessonId: string | null): string | undefined {
  return today?.kind === "ready" && today.lesson.id === taskLessonId ? "Praca domowa z dzisiejszej lekcji" : undefined;
}
