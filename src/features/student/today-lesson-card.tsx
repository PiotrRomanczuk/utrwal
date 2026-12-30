import Link from "next/link";
import { ChevronRight, Clock } from "lucide-react";

type Props = { title: string | null; href: string | null; lessonTime: string | null };

/** The first thing on the start page on a lesson day: one obvious way into today's lesson. */
export function TodayLessonCard({ title, href, lessonTime }: Props) {
  const label = lessonTime ? `Dzisiejsza lekcja · ${lessonTime}` : "Dzisiejsza lekcja";
  return (
    <section aria-label="Dzisiejsza lekcja" className="flex flex-col gap-4 rounded-lg bg-accent p-5 text-accent-ink sm:p-6">
      <div className="font-mono text-label uppercase tracking-[0.06em]">{label}</div>
      {title && href ? (
        <>
          <h2 className="font-display text-[1.75rem] font-extrabold leading-[1.15] tracking-[-0.02em] text-balance">{title}</h2>
          <Link
            href={href}
            className="flex min-h-14 items-center justify-center gap-2 rounded-md bg-accent-ink text-lg font-semibold text-accent sm:self-start sm:px-8"
          >
            Wejdź do lekcji
            <ChevronRight size={20} aria-hidden />
          </Link>
        </>
      ) : (
        <p className="flex items-start gap-2.5 text-[1.0625rem] leading-[1.4]">
          <Clock size={20} className="mt-0.5 flex-none" aria-hidden />
          <span>Materiały pojawią się tutaj na początku lekcji. Wtedy odśwież stronę.</span>
        </p>
      )}
    </section>
  );
}
