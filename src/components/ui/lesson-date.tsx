import { weekdayShort } from "@/lib/dates";

/** Date set as a notebook margin column: the one "exercise book" line in the interface. */
export function LessonDate({ isoDate }: { isoDate: string }) {
  const [, month, day] = isoDate.split("-");
  return (
    <div className="border-r border-margin pr-3.5 font-mono text-[0.8125rem] leading-[1.3] text-ink-2">
      {weekdayShort(isoDate)}
      <br />
      <span className="text-[1.375rem] font-medium text-ink">{day}</span>
      <br />
      {month}
    </div>
  );
}
