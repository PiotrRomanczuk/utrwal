"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { ProgressSegments, type SegmentState } from "@/components/ui/progress-segments";
import type { RoundResult } from "../types";
import { FeedbackSlot } from "./feedback";
import { QuestionNumber } from "./game-frame-parts";
import type { KeyHint } from "./key-hints";
import { RoundHistory, RoundScore } from "./round-panels";
import { useGameKeys, type KeyHandler } from "./use-game-keys";

type Props = {
  exitHref: string;
  segments: SegmentState[];
  position: number;
  children: ReactNode;
  /** Answers so far; a wide screen lists them beside the question. */
  results: readonly RoundResult[];
  /** Explanations after an answer: under it on a phone, in the side column on a wide screen. */
  details?: ReactNode;
  /** Something to read beside the question: next to it on a wide screen, above it on a phone. */
  aside?: ReactNode;
  /** Keys that play the game, and the line that says so. */
  onKey?: KeyHandler;
  keyHints?: readonly KeyHint[];
};

/** From 1280 px: round so far (or the text to read), the question, then score, keys and explanations. */
const gridClass = "xl:grid xl:max-w-[1560px] xl:grid-rows-[auto_auto_1fr] xl:items-start xl:gap-x-10 xl:gap-y-7";
const questionColumns = "lg:max-w-[840px] xl:grid-cols-[minmax(220px,300px)_minmax(0,1fr)_minmax(240px,320px)]";
const readingColumns = "xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_minmax(220px,260px)]";

export function GameFrame({ exitHref, segments, position, children, results, details, aside, onKey, keyHints }: Props) {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useGameKeys(onKey);
  return (
    <FeedbackSlot value={slot}>
      <header className="flex items-center gap-3 border-b border-line bg-surface px-3 py-1.5">
        <Link href={exitHref} aria-label="Zakończ rundę" className="flex min-h-11 flex-none items-center gap-1 rounded-md pl-1.5 pr-2.5 text-[0.9375rem] font-semibold text-ink">
          <X size={22} aria-hidden />
          Zakończ
        </Link>
        <ProgressSegments segments={segments} position={position} />
      </header>
      <main className={`mx-auto flex w-full max-w-[640px] flex-1 flex-col gap-7 px-5 pb-7 pt-9 lg:pt-12 xl:px-8 ${gridClass} ${aside ? readingColumns : questionColumns}`}>
        {aside ? <div className="xl:sticky xl:top-6 xl:col-start-1 xl:row-span-3 xl:row-start-1">{aside}</div> : null}
        <div className="flex min-w-0 flex-1 flex-col gap-7 lg:flex-none xl:col-start-2 xl:row-start-1">
          <QuestionNumber value={position}>{children}</QuestionNumber>
        </div>
        {details ? <div className="xl:col-start-3 xl:row-start-2">{details}</div> : null}
        {/* Present from the first render and empty until the answer; the negative margin takes back the flex gap while empty. */}
        <div ref={setSlot} role="status" aria-live="polite" className="empty:-mt-7 xl:col-start-2 xl:row-start-2 xl:empty:mt-0" />
        <div className="hidden lg:block xl:col-start-3 xl:row-start-1">
          <RoundScore results={results} total={segments.length} keyHints={keyHints} />
        </div>
        {/* The current question joins the list once it is left behind. */}
        {aside ? null : (
          <div className="hidden xl:col-start-1 xl:row-span-3 xl:row-start-1 xl:block">
            <RoundHistory results={results.slice(0, position - 1)} />
          </div>
        )}
      </main>
    </FeedbackSlot>
  );
}
