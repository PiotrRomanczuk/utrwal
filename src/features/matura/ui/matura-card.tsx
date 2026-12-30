import Link from "next/link";
import { ChevronRight, GraduationCap } from "lucide-react";
import { daysUntil } from "@/lib/dates";

/** Entry to the matura book on the student's home page; shown only when an exam date is set. */
export function MaturaCard({ examDate, href }: { examDate: string; href: string }) {
  const days = Math.max(0, daysUntil(examDate));
  return (
    <Link href={href} className="press group flex items-center gap-4 rounded-lg border-2 border-ink bg-surface p-5 hover:bg-sunken">
      <GraduationCap size={28} aria-hidden className="flex-none" />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="label-mono">Książka maturalna</span>
        <span className="font-display text-xl font-bold">
          {days} {days === 1 ? "dzień" : "dni"} do matury
        </span>
      </div>
      <ChevronRight size={20} aria-hidden className="transition-transform duration-(--motion-fast) group-hover:translate-x-1" />
    </Link>
  );
}
