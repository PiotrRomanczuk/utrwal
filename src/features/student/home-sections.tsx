import Link from "next/link";
import { ChevronRight, Flag, Flame } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { LessonDate } from "@/components/ui/lesson-date";
import { daysUntilLabel, formatDayMonth } from "@/lib/dates";
import { describeReview } from "@/features/review/sizing";
import { CORRECTIONS, DAYS, PHRASES, plural, WORDS } from "@/lib/plural";

type LessonSummary = { id: string; lessonDate: string; title: string; corrections: string[] };
type Counter = [count: number, forms: readonly [string, string, string]];

/** "12 słówek · 3 poprawki": zero counters are noise, so they are left out. */
function countSummary(counters: Counter[]): string {
  const parts = counters.filter(([count]) => count > 0).map(([count, forms]) => plural(count, forms));
  return parts.length ? parts.join(" · ") : "notatka z lekcji";
}

export function DateBanner({ text, isoDate }: { text: string; isoDate: string | null }) {
  return (
    <div className="flex items-center gap-2.5 bg-hl px-5 py-2.5 text-[0.9375rem] font-semibold leading-[1.4] text-hl-ink">
      <Flag size={18} className="flex-none" aria-hidden />
      <span>{text}</span>
      {isoDate ? <span className="ml-auto font-mono text-[0.8125rem] font-medium">{daysUntilLabel(isoDate)}</span> : null}
    </div>
  );
}

type CardProps = { lesson: LessonSummary; href: string; words: number; idioms: number };

export function LatestLessonCard({ lesson, href, words, idioms }: CardProps) {
  return (
    <section>
      <div className="label-mono mb-2">Ostatnia lekcja</div>
      <article className="grid grid-cols-[auto_minmax(0,1fr)] gap-4 rounded-lg border border-line bg-surface p-5">
        <LessonDate isoDate={lesson.lessonDate} />
        <div className="flex flex-col gap-2.5">
          <h3 className="font-display text-[1.3125rem] font-bold leading-[1.2] tracking-[-0.01em] text-balance">{lesson.title}</h3>
          <div className="font-mono text-[0.8125rem] text-ink-2">
            {countSummary([
              [words, WORDS],
              [idioms, PHRASES],
              [lesson.corrections.length, CORRECTIONS],
            ])}
          </div>
          <div className="mt-1">
            <Link href={href} className={buttonClass("secondary", "panel", "text-[0.9375rem]")}>
              Otwórz lekcję
              <ChevronRight size={18} aria-hidden />
            </Link>
          </div>
        </div>
      </article>
    </section>
  );
}

type PracticeProps = { dueCount: number; streak: number; reviewHref: string; pickerHref: string };

export function PracticeCard({ dueCount, streak, reviewHref, pickerHref }: PracticeProps) {
  const review = describeReview(dueCount);
  return (
    <section className="flex flex-col gap-3.5 rounded-lg bg-accent p-5 text-accent-ink">
      <div className="flex items-center justify-between gap-3 font-mono text-label uppercase tracking-[0.06em]">
        Ćwiczenia na dziś
        {streak > 0 ? (
          <span className="flex items-center gap-1 normal-case tracking-normal">
            <Flame size={16} aria-hidden />
            {plural(streak, DAYS)} z rzędu
          </span>
        ) : null}
      </div>
      <div className="flex items-baseline gap-2.5">
        <span className="font-display text-[3.75rem] font-extrabold leading-[0.9] tracking-[-0.03em]">{review.batch}</span>
        <span className="leading-[1.3]">
          {review.headline}
          <br />
          {review.detail}
        </span>
      </div>
      <Link href={reviewHref} className="flex min-h-12 items-center justify-center gap-2 rounded-md bg-accent-ink font-semibold text-accent">
        Powtórka dnia
        <ChevronRight size={18} aria-hidden />
      </Link>
      <Link href={pickerHref} className="text-center text-[0.9375rem] font-semibold underline underline-offset-4">
        albo wybierz grę
      </Link>
    </section>
  );
}

export function LessonLinks({ lessons, base }: { lessons: LessonSummary[]; base: string }) {
  return (
    <section>
      <h2 className="section-title text-xl">Wszystkie lekcje</h2>
      {lessons.map((lesson) => (
        <Link
          key={lesson.id}
          href={`${base}/lekcje/${lesson.id}`}
          className="grid min-h-14 grid-cols-[52px_minmax(0,1fr)_auto] items-center gap-3 border-b border-line py-2.5"
        >
          <span className="font-mono text-[0.8125rem] text-ink-2">{formatDayMonth(lesson.lessonDate)}</span>
          <span className="text-[0.9375rem] leading-[1.35]">{lesson.title}</span>
          <ChevronRight size={18} className="text-ink-2" aria-hidden />
        </Link>
      ))}
    </section>
  );
}
