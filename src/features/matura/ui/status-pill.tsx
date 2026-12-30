import { BookOpen, Check, Circle, Pencil, RotateCcw } from "lucide-react";
import type { UnitStatus } from "../status";

const styles: Record<UnitStatus, { className: string; Icon: typeof Check; label: string }> = {
  new: { className: "border border-line-strong text-ink-2", Icon: Circle, label: "nie zaczęty" },
  lesson: { className: "border-[1.5px] border-ink text-ink", Icon: BookOpen, label: "na lekcji" },
  practice: { className: "border-[1.5px] border-accent bg-accent-soft text-accent", Icon: Pencil, label: "ćwiczę" },
  mastered: { className: "border-[1.5px] border-ok bg-ok-soft text-ok", Icon: Check, label: "opanowany" },
  review: { className: "border-[1.5px] border-rev bg-rev-soft text-rev", Icon: RotateCcw, label: "do powtórki" },
};

export const STATUS_LABELS: Record<UnitStatus, string> = Object.fromEntries(
  Object.entries(styles).map(([status, style]) => [status, style.label]),
) as Record<UnitStatus, string>;

/** Status always carries an icon and a word; colour is only the third signal. */
export function StatusPill({ status, passPct }: { status: UnitStatus; passPct?: number | null }) {
  const { className, Icon, label } = styles[status];
  const showPct = (status === "practice" || status === "review") && passPct !== null && passPct !== undefined;
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[0.8125rem] font-semibold ${className}`}>
      <Icon size={13} strokeWidth={2.5} aria-hidden />
      {label}
      {showPct ? ` ${passPct}%` : null}
    </span>
  );
}
