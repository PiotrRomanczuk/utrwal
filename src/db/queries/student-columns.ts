import { exercises, items, lessons, students, tasks } from "@/db/schema";

// The only columns student-facing queries (student.ts) may select. Teacher-only fields such as
// teacher_notes_md, plan_md, rationale_md, prep_report and profile are deliberately absent;
// student-columns.test.ts fails if one of them sneaks in.

export const studentColumns = {
  id: students.id,
  firstName: students.firstName,
  grade: students.grade,
  bannerText: students.bannerText,
  bannerDate: students.bannerDate,
  nextLessonDate: students.nextLessonDate,
  lessonWeekday: students.lessonWeekday,
  lessonTime: students.lessonTime,
  examDate: students.examDate,
  track: students.track,
  hasDyslexia: students.hasDyslexia,
};

export const lessonColumns = {
  id: lessons.id,
  lessonDate: lessons.lessonDate,
  title: lessons.title,
  notesMd: lessons.notesMd,
  corrections: lessons.corrections,
};

export const itemColumns = {
  id: items.id,
  lessonId: items.lessonId,
  kind: items.kind,
  en: items.en,
  pl: items.pl,
  example: items.example,
  ipa: items.ipa,
  past: items.past,
  pastParticiple: items.pastParticiple,
};

export const taskColumns = { id: tasks.id, lessonId: tasks.lessonId, text: tasks.text, game: tasks.game, doneAt: tasks.doneAt, answerText: tasks.answerText };

export const exerciseColumns = {
  id: exercises.id,
  type: exercises.type,
  prompt: exercises.prompt,
  answers: exercises.answers,
  explanation: exercises.explanation,
  context: exercises.context,
  options: exercises.options,
  lessonId: exercises.lessonId,
};
