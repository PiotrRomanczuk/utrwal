"use client";

import { useEffect } from "react";
import { Bar, BarChart, ReferenceLine, ResponsiveContainer, Tooltip, useActiveTooltipLabel, useIsTooltipActive, XAxis, type BarShapeProps } from "recharts";
import type { DayAnswers } from "../days";
import { dayTotal, weekdayTick } from "../summary";

type Point = DayAnswers & { total: number };
type Props = { days: DayAnswers[]; average: number; selected: string | null; onSelect: (date: string | null) => void };

/** Reports the day under the pointer, finger or arrow keys; the card shows its numbers instead of a tooltip. */
function ActiveDay({ onSelect }: Pick<Props, "onSelect">) {
  const label = useActiveTooltipLabel();
  const isActive = useIsTooltipActive();
  const date = isActive && label !== undefined ? String(label) : null;
  useEffect(() => onSelect(date), [date, onSelect]);
  return null;
}

/** A rectangle with only its top corners rounded. */
function topRounded(x: number, y: number, width: number, height: number): string {
  const r = Math.min(width / 2, height, 7);
  return `M${x},${y + height}v${r - height}q0,${-r} ${r},${-r}h${width - 2 * r}q${r},0 ${r},${r}v${height - r}z`;
}

/** Good answers solid at the bottom, the rest in a light tint above; other days fade while one is selected. */
function DayBar({ x, y, width, height, payload, selected }: BarShapeProps & { selected: string | null }) {
  const day = payload as Point;
  if (!day.total || height <= 0) return null;
  const goodHeight = (height * day.good) / day.total;
  return (
    <g className={`transition-opacity duration-200 motion-reduce:transition-none ${selected && selected !== day.date ? "opacity-35" : ""}`}>
      <path d={topRounded(x, y, width, height)} className="fill-chart-review" />
      {day.good ? <path d={day.review ? `M${x},${y + height}v${-goodHeight}h${width}v${goodHeight}z` : topRounded(x, y, width, height)} className="fill-chart-good" /> : null}
    </g>
  );
}

function DayTick({ x, y, payload, marked }: { x?: number | string; y?: number | string; payload?: { value: string }; marked: string }) {
  const date = payload?.value ?? marked;
  return (
    <text x={x} y={Number(y) + 13} textAnchor="middle" className={date === marked ? "fill-ink text-[0.8125rem] font-bold" : "fill-ink-2 text-[0.8125rem]"}>
      {weekdayTick(date)}
    </text>
  );
}

/** Recharts lives only in this file, so its code is downloaded only where the chart is shown. */
export default function ProgressChart({ days, average, selected, onSelect }: Props) {
  const points: Point[] = days.map((day) => ({ ...day, total: dayTotal(day) }));
  const marked = selected ?? days[days.length - 1].date;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={points} margin={{ top: 6, right: 0, bottom: 0, left: 0 }} barCategoryGap="24%" title="Odpowiedzi w grach dzień po dniu">
        <XAxis dataKey="date" interval={0} height={26} tickLine={false} axisLine={{ stroke: "var(--line-strong)", strokeOpacity: 0.5 }} tick={<DayTick marked={marked} />} />
        <Tooltip content={() => null} cursor={false} />
        <ActiveDay onSelect={onSelect} />
        <Bar dataKey="total" maxBarSize={34} animationDuration={600} animationEasing="ease-out" shape={(props: BarShapeProps) => <DayBar {...props} selected={selected} />} />
        {average ? <ReferenceLine y={average} stroke="var(--chart-average)" strokeDasharray="2 5" strokeLinecap="round" strokeWidth={1.5} /> : null}
      </BarChart>
    </ResponsiveContainer>
  );
}
