import Link from "next/link";
import { ChevronRight } from "lucide-react";

type Props = { href: string; summary: string };

/** The card in the lesson sidebar (all screens). */
export function PracticeCard({ href, summary }: Props) {
  return (
    <Link href={href} className="flex min-h-14 items-center justify-between gap-3 rounded-[10px] bg-accent px-5 py-3 font-semibold text-accent-ink">
      <span className="flex flex-col gap-0.5">
        Ćwicz z tej lekcji
        <span className="font-mono text-[0.8125rem] font-normal">{summary}</span>
      </span>
      <ChevronRight size={20} className="flex-none" aria-hidden />
    </Link>
  );
}

/** Phones only: the lesson page is long, so the same link stays within reach at the bottom. */
export function PracticeBar({ href, summary }: Props) {
  return (
    // Right padding keeps the link clear of the floating bug-report button (size-11 + right-3).
    <div className="sticky bottom-0 z-10 border-t border-line bg-surface pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-4 pr-[4.5rem] pt-3 md:hidden">
      <Link href={href} className="flex min-h-12 items-center justify-between gap-3 rounded-md bg-accent px-4 py-2 font-semibold text-accent-ink">
        <span className="flex flex-col gap-0.5">
          Ćwicz z tej lekcji
          <span className="font-mono text-[0.75rem] font-normal">{summary}</span>
        </span>
        <ChevronRight size={20} className="flex-none" aria-hidden />
      </Link>
    </div>
  );
}
