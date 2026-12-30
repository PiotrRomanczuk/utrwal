import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { MaturaItemView } from "@/db/queries/matura";
import { FORMAT_LABELS } from "../diagnosis";
import { sourceLabel } from "../labels";
import { nationalLine } from "./verdict-panel";
import { Chip, GapSentence } from "./task-text";

export type FormatStat = { format: string; itemCount: number; passPct: number | null; attempts: number };
export type DaySession = { day: string; total: number; passed: number };

export function ExamExample({ item }: { item: MaturaItemView }) {
  const national = nationalLine(item.nationalPct, item.sheet);
  return (
    <section className="flex flex-col gap-3">
      <h2 className="section-title text-xl">Jak to wygląda na maturze</h2>
      <div className="label-mono">{sourceLabel(item)} · {FORMAT_LABELS[item.format].toLowerCase()}</div>
      {item.sourceSentence ? <p className="max-w-[34em] font-reading text-task">{item.sourceSentence}</p> : null}
      {item.keyword ? <div><Chip>{item.keyword}</Chip></div> : null}
      <GapSentence stem={item.stem} fill="" state="empty" />
      {national ? <p className="text-[0.9375rem] text-ink-2">{national}</p> : null}
    </section>
  );
}

export function FormatList({ stats, base }: { stats: FormatStat[]; base: string }) {
  return (
    <section>
      <h2 className="section-title text-xl">Ćwicz według formatu CKE</h2>
      {stats.map((stat) => (
        <Link key={stat.format} href={`${base}/cwicz?format=${stat.format}`} className="press group -mx-2 flex min-h-16 items-center gap-4 rounded-md border-b border-line px-2 py-3 hover:bg-surface active:bg-sunken">
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-semibold">{FORMAT_LABELS[stat.format]}</span>
              <span className="font-mono text-[0.8125rem] text-ink-2">
                {stat.passPct !== null ? `${stat.passPct}% · ` : ""}
                {stat.itemCount} zad.
              </span>
            </div>
            <span className="relative h-1.5 rounded-full bg-line" aria-hidden>
              {stat.passPct !== null ? <span className="absolute inset-y-0 left-0 origin-left animate-grow rounded-full bg-accent" style={{ width: `${stat.passPct}%` }} /> : null}
            </span>
          </div>
          <ChevronRight size={18} className="text-ink-2 transition-transform duration-(--motion-fast) group-hover:translate-x-0.5" aria-hidden />
        </Link>
      ))}
    </section>
  );
}

export function SessionHistory({ sessions }: { sessions: DaySession[] }) {
  if (!sessions.length) return null;
  return (
    <section>
      <h2 className="section-title text-xl">Historia</h2>
      {sessions.map((session) => (
        <div key={session.day} className="flex min-h-12 items-center justify-between border-b border-line py-2 text-[0.9375rem]">
          <span className="font-mono text-ink-2">{session.day.split("-").reverse().join(".")}</span>
          <span>
            {session.passed}/{session.total} dobrze
          </span>
        </div>
      ))}
    </section>
  );
}
