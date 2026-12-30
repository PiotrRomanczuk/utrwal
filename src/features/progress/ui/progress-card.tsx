"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { formatDayMonth, formatLongDate } from "@/lib/dates";
import { ANSWERS, plural } from "@/lib/plural";
import type { DayAnswers } from "../days";
import { dayTotal, firstRange, formatRange, summarize, type RangeDays } from "../summary";
import { ProgressRing } from "./progress-ring";
import { RangeSwitch } from "./range-switch";

const ProgressChart = dynamic(() => import("./progress-chart"), { ssr: false });

const cell = "border-b border-ink/10 py-1.5 text-right first:text-left";

function DaysTable({ days }: { days: DayAnswers[] }) {
  return (
    <table className="mt-2 w-full text-[0.875rem]">
      <thead className="text-ink-2">
        <tr>
          {["Dzień", "Dobrze", "Do powtórki"].map((name) => (
            <th key={name} scope="col" className={`${cell} font-normal`}>{name}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {days.filter((day) => dayTotal(day)).toReversed().map((day) => (
          <tr key={day.date}>
            <td className={cell}>{formatDayMonth(day.date)}</td>
            <td className={cell}>{day.good}</td>
            <td className={cell}>{day.review}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** The big number: the whole range, or the one day being pointed at. */
function Headline({ shown, day }: { shown: DayAnswers[]; day?: DayAnswers }) {
  const sum = summarize(day ? [day] : shown);
  const [count, ...unit] = plural(day ? sum.total : sum.average, ANSWERS).split(" ");
  return (
    <div className="flex items-center justify-between gap-4">
      <div aria-live="polite" className="min-w-0">
        <div className="text-[0.8125rem] font-semibold text-ink-2">{day ? formatLongDate(day.date) : "Średnio w dniu ćwiczeń"}</div>
        <div className="flex items-baseline gap-1.5">
          <span className="text-[2.75rem] font-bold leading-tight tabular-nums tracking-[-0.03em]">{count}</span>
          <span className="font-semibold text-ink-2">{unit.join(" ")}</span>
        </div>
        <div className="text-[0.8125rem] text-ink-2">{day ? `${day.good} dobrze, ${day.review} do powtórki` : `${formatRange(shown)}, ${sum.activeDays} z ${shown.length} dni`}</div>
      </div>
      <ProgressRing percent={sum.percent} />
    </div>
  );
}

/** Answers of the last one or two weeks, day by day. Shown once there is at least one answer. */
export function ProgressCard({ days }: { days: DayAnswers[] }) {
  const [range, setRange] = useState<RangeDays>(() => firstRange(days));
  const [selected, setSelected] = useState<string | null>(null);
  const shown = days.slice(-range);
  return (
    <section aria-labelledby="progress-title" className="glass-glow relative isolate">
      <div className="glass-card flex flex-col gap-5 rounded-[28px] p-5">
        <h2 id="progress-title" className="text-xl font-bold tracking-[-0.01em]">Twoje postępy</h2>
        <RangeSwitch value={range} onChange={setRange} />
        <Headline shown={shown} day={shown.find((day) => day.date === selected)} />
        {/* Fixed height, so the page does not jump when the chart arrives. */}
        <div className="h-[190px]">
          <ProgressChart days={shown} average={summarize(shown).average} selected={selected} onSelect={setSelected} />
        </div>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[0.8125rem] text-ink-2" aria-label="Legenda">
          <li className="flex items-center gap-1.5"><span aria-hidden className="size-2.5 rounded-full bg-chart-good" />dobrze</li>
          <li className="flex items-center gap-1.5"><span aria-hidden className="size-2.5 rounded-full bg-chart-review" />do powtórki</li>
          <li className="flex items-center gap-1.5"><span aria-hidden className="w-4 border-t-2 border-dotted border-chart-average" />średnia</li>
        </ul>
        <details>
          <summary className="cursor-pointer text-[0.9375rem] font-semibold text-accent">Pokaż liczby</summary>
          <DaysTable days={shown} />
        </details>
      </div>
    </section>
  );
}
