import { formatDayMonth } from "@/lib/dates";
import { ANSWERS, DAYS, plural } from "@/lib/plural";

export type WeeklyReportData = {
  firstName: string;
  fromIso: string;
  toIso: string;
  lessons: Array<{ lessonDate: string; title: string }>;
  practice: { days: number; answers: number; correct: number; minutes: number; reviews: number; lessonsOpened: number };
  streak: number;
  homework: { lessonDate: string; tasks: Array<{ text: string; isDone: boolean }> } | null;
  weakWords: Array<{ en: string; pl: string }>;
};

const SIGNATURE = "Piotr Romańczuk";

function practiceLine({ practice, streak }: WeeklyReportData): string {
  // Gender-neutral on purpose: the app stores only a first name.
  if (practice.answers === 0) return "W tym tygodniu nie było jeszcze ćwiczeń na stronie z lekcjami.";
  const accuracy = Math.round((practice.correct / practice.answers) * 100);
  const time = practice.minutes > 0 ? `, ok. ${practice.minutes} min` : "";
  const extras = [
    streak > 1 ? `Seria: ${plural(streak, DAYS)} z rzędu.` : null,
    practice.reviews > 0 ? `Ukończone powtórki dnia: ${practice.reviews}.` : null,
    practice.lessonsOpened > 0 ? `Przeczytane notatki z lekcji: ${practice.lessonsOpened}.` : null,
  ].filter(Boolean);
  const head = `Ćwiczenia na stronie: ${plural(practice.days, DAYS)}${time}, ${plural(practice.answers, ANSWERS)}, ${accuracy}% poprawnych.`;
  return [head, ...extras].join(" ");
}

/** Plain-text weekly summary the teacher reviews, edits and sends to the parent. */
export function composeParentReport(data: WeeklyReportData): { subject: string; body: string } {
  const period = `${formatDayMonth(data.fromIso)}–${formatDayMonth(data.toIso)}`;
  const lessons = data.lessons.length
    ? data.lessons.map((lesson) => `- ${formatDayMonth(lesson.lessonDate)}: ${lesson.title || "lekcja"}`).join("\n")
    : "- w tym tygodniu nie było lekcji";
  const sections = [
    "Dzień dobry,",
    `krótkie podsumowanie tygodnia ${period} z angielskiego.`,
    `Lekcje:\n${lessons}`,
    practiceLine(data),
  ];
  if (data.homework?.tasks.length) {
    const done = data.homework.tasks.filter((task) => task.isDone).length;
    const list = data.homework.tasks.map((task) => `- [${task.isDone ? "x" : " "}] ${task.text}`).join("\n");
    sections.push(`Praca domowa z lekcji ${formatDayMonth(data.homework.lessonDate)}: zrobione ${done} z ${data.homework.tasks.length}.\n${list}`);
  }
  if (data.weakWords.length) {
    sections.push(`Warto jeszcze powtórzyć: ${data.weakWords.map((word) => `${word.en} (${word.pl})`).join(", ")}.`);
  }
  sections.push(`Pozdrawiam,\n${SIGNATURE}`);
  return { subject: `${data.firstName}: angielski, podsumowanie tygodnia ${period}`, body: sections.join("\n\n") };
}
