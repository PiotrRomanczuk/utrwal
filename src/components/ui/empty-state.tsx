import type { ReactNode } from "react";

export function EmptyState({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-1.5 rounded-lg border-[1.5px] border-dashed border-line-strong px-5 py-6">
      <div className="font-display text-[1.1875rem] font-bold">{title}</div>
      <div className="text-ink-2">{text}</div>
      {children ? <div className="mt-1.5">{children}</div> : null}
    </div>
  );
}
