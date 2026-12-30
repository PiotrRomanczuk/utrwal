import type { ReactNode } from "react";

/** Task text set for a dyslexic reader: 19px Atkinson, wide spacing, short lines, no italics. */
export function TaskText({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`max-w-[34em] font-reading text-task [word-spacing:0.12em] ${className}`}>{children}</div>;
}

type GapState = "empty" | "typing" | "ok" | "bad";

const gapStyles: Record<GapState, string> = {
  empty: "min-w-[5.5em] border-b-2 border-line-strong bg-sunken",
  typing: "border-b-2 border-accent font-semibold",
  ok: "border-b-2 border-ok font-semibold",
  bad: "border-b-2 border-bad font-semibold",
};

/** The stem with its "___" replaced by the current answer (or a blank line). */
export function GapSentence({ stem, fill, state, before }: { stem: string; fill: string; state: GapState; before?: ReactNode }) {
  const [head, ...rest] = stem.split("___");
  return (
    <TaskText>
      {head}
      {before}
      <span className={`mx-0.5 inline-block rounded-t-sm px-1.5 align-baseline ${gapStyles[fill ? state : "empty"]}`}>{fill || " "}</span>
      {rest.join("___")}
    </TaskText>
  );
}

export function Chip({ children, tone = "key" }: { children: ReactNode; tone?: "key" | "word" | "pl" }) {
  const tones = {
    key: "border-2 border-ink px-3 py-1 text-[1.0625rem] font-bold tracking-[0.1em]",
    word: "border-[1.5px] border-line-strong bg-surface px-2.5 py-0.5 font-semibold",
    pl: "bg-hl px-2 py-0.5 font-semibold text-hl-ink",
  };
  return <span className={`inline-flex items-center rounded-md font-reading ${tones[tone]}`}>{children}</span>;
}

export function WordCounter({ count, limit }: { count: number; limit: number | null }) {
  if (!limit) return null;
  const isOver = count > limit;
  return (
    <div className="flex items-center justify-between gap-3 text-[0.875rem]">
      <span className={isOver ? "font-semibold text-bad" : "text-ink-2"} aria-live="polite">
        {isOver ? `Za dużo o ${count - limit}: limit to ${limit} wyrazów` : count ? "Mieści się w limicie" : `Maksymalnie ${limit} wyrazów`}
      </span>
      <span className={`rounded-md border px-2 py-0.5 font-mono ${isOver ? "border-bad text-bad" : "border-line text-ink-2"}`}>
        {count}/{limit} słów
      </span>
    </div>
  );
}
