import Link from "next/link";
import { ArrowLeft } from "lucide-react";

function Brand({ small = false }: { small?: boolean }) {
  return (
    <div className={`flex items-center gap-2 font-display font-extrabold tracking-[-0.01em] ${small ? "pr-2 text-[1.0625rem]" : "text-lg"}`}>
      {small ? null : <span aria-hidden className="h-[18px] w-3 -skew-x-12 rounded-[2px] border-[1.5px] border-ink bg-hl" />}
      Lesson Notes
    </div>
  );
}

export function HomeHeader({ name, grade }: { name: string; grade: string }) {
  return (
    <header className="flex items-center justify-between gap-3 border-b border-line bg-surface px-5 py-3">
      <Brand />
      <div className="font-mono text-[0.8125rem] text-ink-2">{[name, grade].filter(Boolean).join(" · ")}</div>
    </header>
  );
}

export function BackHeader({ href, label }: { href: string; label: string }) {
  return (
    <header className="flex items-center justify-between gap-3 border-b border-line bg-surface px-3 py-1.5">
      <Link href={href} className="inline-flex min-h-11 items-center gap-1.5 px-2 font-medium text-ink">
        <ArrowLeft size={20} aria-hidden />
        {label}
      </Link>
      <Brand small />
    </header>
  );
}
