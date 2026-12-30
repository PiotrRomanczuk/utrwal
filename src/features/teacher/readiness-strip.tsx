import Link from "next/link";
import { AlertTriangle, CheckCircle2, Clock } from "lucide-react";
import { EXERCISES, plural, WORDS } from "@/lib/plural";
import type { Readiness, UpcomingLesson } from "./readiness";

const tones = {
  ready: { className: "border-ok bg-ok-soft text-ok", Icon: CheckCircle2 },
  pending: { className: "border-rev bg-rev-soft text-rev", Icon: Clock },
  alarm: { className: "border-bad bg-bad-soft text-bad", Icon: AlertTriangle },
} as const;

function counts(lesson: UpcomingLesson): string {
  return [lesson.hasPlan ? "plan" : "bez planu", plural(lesson.exercises, EXERCISES), plural(lesson.items, WORDS), "A–D ✓"].join(" · ");
}

/** Is the next lesson prepared? Green = ready (A–D passed), amber = the night run still has time, red = act now. */
export function ReadinessStrip({ readiness }: { readiness: Readiness }) {
  const { className, Icon } = tones[readiness.tone];
  const label = readiness.tone === "ready" ? "Gotowa" : readiness.label;
  const reasons = readiness.tone === "ready" ? [] : readiness.reasons;
  return (
    <div role="status" aria-label="Gotowość lekcji" data-tone={readiness.tone} className={`flex flex-wrap items-start gap-x-3 gap-y-1.5 rounded-md border-[1.5px] px-3.5 py-2.5 md:col-span-3 ${className}`}>
      <Icon size={18} className="mt-0.5 flex-none" aria-hidden />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="font-semibold">
          {label}
          {readiness.tone === "ready" ? <span className="ml-2 font-mono text-[0.8125rem] font-normal">{counts(readiness.lesson)}</span> : null}
        </span>
        {reasons.length ? (
          <ul className="flex flex-col gap-0.5 text-[0.875rem] text-ink">
            {reasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        ) : null}
      </div>
      {readiness.lesson ? (
        <Link href={`/teacher/lessons/${readiness.lesson.id}`} className="flex min-h-9 items-center rounded-md px-2 text-[0.875rem] font-semibold underline underline-offset-2">
          {readiness.lesson.title || "Otwórz lekcję"}
        </Link>
      ) : null}
    </div>
  );
}
