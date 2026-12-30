import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getStudentByToken } from "@/db/queries/student";
import { hasMaturaBook } from "@/features/levels/levels";
import { focusUnit, type Track } from "@/features/matura/book";
import { loadBook } from "@/features/matura/load";
import { FocusCard, LanguageBar, SheetList, TrackSection } from "@/features/matura/ui/book-view";
import { BackHeader } from "@/features/student/headers";
import { daysUntil, formatLongDate } from "@/lib/dates";

export const metadata: Metadata = { title: "Książka maturalna" };

const TRACK_ORDER: Track[] = ["G", "S", "R", "P"];

export default async function MaturaBookPage({ params }: PageProps<"/u/[token]/matura">) {
  const { token } = await params;
  const student = await getStudentByToken(token);
  if (!student || !hasMaturaBook(student)) notFound();

  const { book, sheets, score } = await loadBook(student.id);
  const days = Math.max(0, daysUntil(student.examDate));
  const focus = focusUnit(book);
  const base = `/u/${token}/matura`;

  return (
    <>
      <BackHeader href={`/u/${token}`} label="Start" />
      <main className="mx-auto flex w-full max-w-[1120px] flex-col gap-8 px-5 pb-14 pt-7">
        <div className="flex flex-wrap items-start gap-7">
          <div className="flex min-w-0 flex-[1_1_320px] animate-enter flex-col gap-4">
            <div className="label-mono">Książka maturalna · angielski rozszerzony</div>
            <div className="flex items-baseline gap-3">
              <span className="animate-celebrate font-display text-[5rem] font-extrabold leading-none tracking-[-0.05em]">{days}</span>
              <span className="font-display text-2xl font-bold">{days === 1 ? "dzień" : "dni"} do matury</span>
            </div>
            <div className="font-mono text-[0.875rem] text-ink-2">{formatLongDate(student.examDate)} {student.examDate.slice(0, 4)}</div>
            {score ? <LanguageBar own={score.own} national={score.national} /> : null}
          </div>
          {focus ? (
            <div className="min-w-0 flex-[1_1_380px]">
              <FocusCard unit={focus} base={base} />
            </div>
          ) : null}
        </div>
        <div className="grid gap-9 lg:grid-cols-2">
          {TRACK_ORDER.map((track) => (
            <TrackSection key={track} track={track} units={book.filter((unit) => unit.track === track)} base={base} />
          ))}
        </div>
        <SheetList sheets={sheets} base={base} />
      </main>
    </>
  );
}
