import { Activity, ChevronRight } from "lucide-react";
import { formatDayMonth, weekdayShort } from "@/lib/dates";
import type { ActivityDay, ActivityLine } from "./activity-text";

const DOT: Record<ActivityLine["tone"], string> = {
  visit: "bg-line-strong",
  practice: "bg-accent",
  done: "bg-ok",
  teacher: "bg-hl border border-ink",
};

/** One line per day; the day's events open on demand, so two busy weeks stay one screen long. */
export function ActivityTimeline({ days }: { days: ActivityDay[] }) {
  return (
    <section className="flex flex-col gap-2 rounded-lg border border-line bg-surface px-5 py-[18px]">
      <div className="flex items-center gap-2 font-semibold">
        <Activity size={18} aria-hidden />
        Aktywność · ostatnie 14 dni
      </div>
      {days.length ? (
        <ol className="flex flex-col">
          {days.map(({ day, summary, lines }) => (
            <li key={day} className="border-b border-line last:border-0">
              <details className="group">
                <summary className="grid cursor-pointer list-none grid-cols-[18px_5.5rem_minmax(0,1fr)] items-baseline gap-2 py-2 [&::-webkit-details-marker]:hidden">
                  <ChevronRight size={14} aria-hidden className="self-center text-ink-2 transition-transform group-open:rotate-90" />
                  <span className="label-mono text-[0.8125rem]" title={day}>
                    {weekdayShort(day)} {formatDayMonth(day)}
                  </span>
                  <span className="text-[0.9375rem] leading-[1.4]">{summary}</span>
                </summary>
                <ol className="mb-2 ml-[26px] flex flex-col border-l border-line pl-3">
                  {lines.map((line, index) => (
                    <li key={index} className="grid grid-cols-[48px_10px_minmax(0,1fr)] items-baseline gap-2.5 py-1">
                      <span className="font-mono text-[0.8125rem] text-ink-2">{line.time}</span>
                      <span aria-hidden className={`size-2 rounded-full ${DOT[line.tone]}`} />
                      <span className="text-[0.875rem] leading-[1.4]">{line.text}</span>
                    </li>
                  ))}
                </ol>
              </details>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-ink-2">Brak aktywności w ostatnich dwóch tygodniach.</p>
      )}
    </section>
  );
}
