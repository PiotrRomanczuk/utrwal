import { ChevronRight, PenLine } from "lucide-react";
import { Correction, Note } from "@/components/ui/markdown";
import { PhraseList, VerbTable } from "@/features/student/lesson-sections";
import { PracticeBar, PracticeCard } from "@/features/student/practice-cta";
import { TaskList, type Task } from "@/features/student/task-list";
import { VocabTable } from "@/features/student/vocab-table";
import { formatFullDate, weekdayLong } from "@/lib/dates";
import { EXERCISES, plural, WORDS } from "@/lib/plural";

type LessonItem = {
  id: string;
  kind: "word" | "idiom" | "irregular_verb";
  en: string;
  pl: string;
  example: string | null;
  ipa: string | null;
  past: string | null;
  pastParticiple: string | null;
};

type Props = {
  token: string;
  lesson: {
    id: string;
    lessonDate: string;
    title: string;
    notesMd: string;
    corrections: string[];
  };
  items: LessonItem[];
  tasks: Task[];
  exerciseCount: number;
  /** Teacher preview: nothing is saved and links into practice are inert (a draft has no practice yet). */
  isPreview?: boolean;
};

/** The student's lesson page body; shared by /u/<token>/lekcje/<id> and the teacher's draft preview. */
export function LessonView({
  token,
  lesson,
  items,
  tasks,
  exerciseCount,
  isPreview = false,
}: Props) {
  const words = items.filter((item) => item.kind === "word");
  const phrases = items.filter((item) => item.kind === "idiom");
  const verbs = items.filter((item) => item.kind === "irregular_verb");
  const practiceSummary = [
    items.length ? plural(items.length, WORDS) : null,
    exerciseCount ? plural(exerciseCount, EXERCISES) : null,
  ].filter(Boolean);
  const hasPractice = practiceSummary.length > 0;
  const summary = practiceSummary.join(" · ");
  const practiceHref = `/u/${token}/cwiczenia?lekcja=${lesson.id}`;

  return (
    <>
      <main className="mx-auto flex w-full max-w-[1120px] flex-col gap-6 px-5 pb-14 pt-7">
        <div className="flex flex-col gap-1.5">
          <div className="label-mono text-[0.8125rem]">
            {weekdayLong(lesson.lessonDate)} ·{" "}
            {formatFullDate(lesson.lessonDate)}
          </div>
          <h1 className="max-w-[20ch] font-display text-h1 font-extrabold tracking-[-0.025em] text-balance">
            {lesson.title}
          </h1>
        </div>
        <div className="flex flex-wrap items-start gap-8">
          <article className="flex min-w-0 flex-[2_1_600px] flex-col gap-9">
            {lesson.notesMd.trim() ? (
              <section className="relative rounded-lg border border-line bg-surface py-[22px] pl-11 pr-5">
                <div
                  aria-hidden
                  className="absolute bottom-0 left-7 top-0 w-[1.5px] bg-margin"
                />
                <Note markdown={lesson.notesMd} />
              </section>
            ) : null}
            {words.length ? <VocabTable words={words} /> : null}
            {phrases.length ? <PhraseList phrases={phrases} /> : null}
            {verbs.length ? <VerbTable verbs={verbs} /> : null}
          </article>
          <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-5">
            {tasks.length ? (
              <TaskList
                token={token}
                title="Praca domowa"
                tasks={tasks}
                isPreview={isPreview}
              />
            ) : null}
            {lesson.corrections.length ? (
              <section className="rounded-lg border-2 border-bad bg-surface px-5 py-[18px]">
                <h2 className="mb-2.5 flex items-center gap-2 font-display text-[1.1875rem] font-bold text-bad">
                  <PenLine size={20} aria-hidden />
                  Poprawki
                </h2>
                <ul className="flex flex-col gap-2.5">
                  {lesson.corrections.map((correction, index) => (
                    <li
                      key={index}
                      className="border-b border-line pb-2.5 last:border-0 last:pb-0"
                    >
                      <Correction markdown={correction} />
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
            {hasPractice && isPreview ? (
              <div className="flex min-h-14 items-center justify-between gap-3 rounded-[10px] bg-accent px-5 py-3 font-semibold text-accent-ink">
                <span className="flex flex-col gap-0.5">
                  Ćwicz z tej lekcji
                  <span className="font-mono text-[0.8125rem] font-normal">
                    {summary}
                  </span>
                </span>
                <ChevronRight size={20} className="flex-none" aria-hidden />
              </div>
            ) : null}
            {hasPractice && !isPreview ? (
              <PracticeCard href={practiceHref} summary={summary} />
            ) : null}
          </aside>
        </div>
      </main>
      {hasPractice && !isPreview ? (
        <PracticeBar href={practiceHref} summary={summary} />
      ) : null}
    </>
  );
}
