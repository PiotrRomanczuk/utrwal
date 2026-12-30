import Link from "next/link";
import { Check, ChevronRight, CircleHelp, FolderInput, Grid2x2, Headphones, Layers, ListChecks, ListOrdered, PenLine, Puzzle, Timer, Repeat, Shuffle, Type, type LucideIcon } from "lucide-react";
import type { GameInfo, GameSlug } from "../catalog";
import type { GameStatus } from "../picker-status";

const ICONS: Record<GameSlug, LucideIcon> = {
  fiszki: Layers,
  quiz: CircleHelp,
  dopasowywanie: Shuffle,
  memory: Grid2x2,
  luki: PenLine,
  pisownia: Type,
  dyktando: Headphones,
  czasowniki: Repeat,
  "prawda-falsz": ListChecks,
  ukladanka: Puzzle,
  transformacje: Timer,
  sortowanie: FolderInput,
  kolejnosc: ListOrdered,
};

type RowProps = { game: GameInfo; href: string; isAvailable: boolean; status: GameStatus };

/** One game per row: what it is on the left, how far the student got on the right. */
export function GameRow({ game, href, isAvailable, status }: RowProps) {
  const Icon = ICONS[game.slug];
  const isDone = status.state === "done";
  const body = (
    <>
      <span className={`grid size-11 flex-none place-items-center rounded-md ${isDone ? "bg-ok-soft text-ok" : "bg-accent-soft text-accent"}`}>
        {isDone ? <Check size={22} strokeWidth={2.5} aria-hidden /> : <Icon size={22} aria-hidden />}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-display text-[1.0625rem] font-bold leading-[1.2] tracking-[-0.01em]">{game.name}</span>
          {status.homework ? <HomeworkTag isDone={status.homework === "done"} /> : null}
        </span>
        <span className="text-sm leading-[1.4] text-ink-2">{isAvailable ? game.description : "Za mało materiału w tym zakresie."}</span>
      </span>
      {isAvailable ? (
        <span className="flex flex-none items-center gap-2">
          <span className={`font-mono text-[0.8125rem] ${status.state === "todo" ? "text-ink-2" : "font-medium text-ink"}`}>{status.label}</span>
          <ChevronRight size={18} className="text-ink-2" aria-hidden />
        </span>
      ) : null}
    </>
  );
  const shape = "flex items-center gap-3.5 border-b border-line py-3.5";
  if (!isAvailable) return <li className={`${shape} text-ink-2`}>{body}</li>;
  return (
    <li>
      <Link href={href} className={`${shape} min-h-[72px] w-full hover:bg-surface`}>
        {body}
      </Link>
    </li>
  );
}

function HomeworkTag({ isDone }: { isDone: boolean }) {
  return (
    <span className={`rounded-[4px] px-1.5 py-0.5 font-mono text-[0.6875rem] uppercase tracking-[0.04em] ${isDone ? "bg-ok-soft text-ok" : "bg-hl text-hl-ink"}`}>
      {isDone ? "Praca domowa ✓" : "Praca domowa"}
    </span>
  );
}
