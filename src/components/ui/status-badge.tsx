import { Check, Pencil, RotateCcw, X } from "lucide-react";

const styles = {
  draft: { className: "border-[1.5px] border-dashed border-line-strong text-ink-2", Icon: Pencil, label: "Szkic" },
  published: { className: "bg-ok-soft text-ok", Icon: Check, label: "Opublikowana" },
  ok: { className: "bg-ok-soft text-ok", Icon: Check, label: "Dobrze" },
  bad: { className: "bg-bad-soft text-bad", Icon: X, label: "Źle" },
  review: { className: "bg-rev-soft text-rev", Icon: RotateCcw, label: "Do powtórki" },
} as const;

export type Status = keyof typeof styles;

/** Every state carries an icon and a word; colour is only the third signal. */
export function StatusBadge({ status, label }: { status: Status; label?: string }) {
  const { className, Icon, label: defaultLabel } = styles[status];
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[0.8125rem] font-semibold ${className}`}>
      <Icon size={12} strokeWidth={3} aria-hidden />
      {label ?? defaultLabel}
    </span>
  );
}
