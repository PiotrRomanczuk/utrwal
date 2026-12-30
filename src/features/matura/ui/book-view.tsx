import Link from "next/link";
import { ChevronRight, Timer } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { TRACKS, type BookUnit, type Track } from "../book";
import { StatusPill } from "./status-pill";

export function LanguageBar({ own, national }: { own: number; national: number | null }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3 text-[0.9375rem]">
        <span className="font-semibold">Środki językowe</span>
        <span>
          Ty <strong>{own}%</strong>
          {national !== null ? <span className="text-ink-2"> · Polska {national}%</span> : null}
        </span>
      </div>
      <div className="relative h-2 rounded-full bg-line">
        <span className="absolute inset-y-0 left-0 origin-left animate-grow rounded-full bg-accent" style={{ width: `${own}%` }} />
        {national !== null ? <span className="absolute -inset-y-1 w-0.5 bg-ink" style={{ left: `${national}%` }} aria-hidden /> : null}
      </div>
      {national !== null ? <span className="text-[0.8125rem] text-ink-2">Kreska to średnia krajowa z tych samych zadań.</span> : null}
    </div>
  );
}

export function FocusCard({ unit, base }: { unit: BookUnit; base: string }) {
  return (
    <section className="flex animate-enter flex-col gap-4 rounded-lg border-2 border-ink bg-surface p-5 [animation-delay:var(--motion-fast)]">
      <div className="flex items-center justify-between gap-3">
        <span className="label-mono">Na ten tydzień</span>
        <StatusPill status={unit.status} passPct={unit.passPct} />
      </div>
      <div className="flex items-baseline gap-3">
        <span className="font-display text-3xl font-extrabold">{unit.id}</span>
        <span className="border-l border-margin pl-3 font-display text-xl font-bold leading-tight">{unit.title}</span>
      </div>
      <p className="text-[0.9375rem] text-ink-2">{unit.summary}</p>
      <div className="flex flex-col gap-2.5 sm:flex-row">
        {unit.itemCount ? (
          <Link href={`${base}/${unit.id}/cwicz`} className={buttonClass("primary", "student", "flex-1")}>
            Ćwicz dalej
          </Link>
        ) : null}
        <Link href={`${base}/${unit.id}`} className={buttonClass("secondary", "student", "flex-1")}>
          Strona działu
        </Link>
      </div>
    </section>
  );
}

export function TrackSection({ track, units, base }: { track: Track; units: BookUnit[]; base: string }) {
  const mastered = units.filter((unit) => unit.status === "mastered").length;
  return (
    <section className="stagger-enter">
      <div className="section-title flex items-center gap-3">
        <span className="grid size-9 place-items-center rounded-md border-2 border-ink font-display text-lg">{track}</span>
        <h2 className="flex-1 text-xl">{TRACKS[track]}</h2>
        <span className="font-mono text-[0.8125rem] font-normal text-ink-2">
          {units[0]?.id}–{units.at(-1)?.id} · {mastered}/{units.length}
        </span>
      </div>
      {units.map((unit) => (
        <Link key={unit.id} href={`${base}/${unit.id}`} className="press -mx-2 grid min-h-14 grid-cols-[44px_minmax(0,1fr)_auto] items-center gap-3 rounded-md border-b border-line px-2 py-2.5 hover:bg-surface active:bg-sunken">
          <span className="font-mono text-[0.8125rem] text-ink-2">{unit.id}</span>
          <span className="border-l border-margin pl-3 leading-snug">{unit.title}</span>
          <StatusPill status={unit.status} passPct={unit.passPct} />
        </Link>
      ))}
    </section>
  );
}

export type SheetLink = { sheet: string; task: string; label: string; count: number };

export function SheetList({ sheets, base }: { sheets: SheetLink[]; base: string }) {
  if (!sheets.length) return null;
  return (
    <section className="stagger-enter">
      <h2 className="section-title flex items-center gap-2 text-xl">
        <Timer size={20} aria-hidden />
        Arkusz na czas
      </h2>
      <p className="mt-2 text-[0.9375rem] text-ink-2">Całe zadanie jak na maturze, ze stoperem; sprawdzanie dopiero na końcu.</p>
      {sheets.map((sheet) => (
        <Link key={`${sheet.sheet}-${sheet.task}`} href={`${base}/arkusz/${sheet.sheet}/${sheet.task}`} className="press group -mx-2 flex min-h-14 items-center justify-between gap-3 rounded-md border-b border-line px-2 py-2.5 hover:bg-surface active:bg-sunken">
          <span>{sheet.label}</span>
          <span className="flex items-center gap-1 font-mono text-[0.8125rem] text-ink-2">
            {sheet.count} pkt
            <ChevronRight size={16} aria-hidden className="transition-transform duration-(--motion-fast) group-hover:translate-x-0.5" />
          </span>
        </Link>
      ))}
    </section>
  );
}
