"use client";

import { createContext, useContext, useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Check, RotateCcw } from "lucide-react";
import { SKIPPED_ANSWER } from "../types";
import { AnswerDiffView, type AnswerComparison } from "./answer-diff-view";
import { useGameKeys } from "./use-game-keys";

/** The live region of the frame; `Feedback` renders into it, so it is already in the DOM when the answer comes. */
export const FeedbackSlot = createContext<HTMLElement | null>(null);

type FeedbackProps = {
  isCorrect: boolean;
  isClose?: boolean;
  /** Counted as correct, but only because a typo is tolerated: shown as "Prawie." with the right spelling. */
  isTypo?: boolean;
  /** Sentence in the app's language; wrap words of the topic in `InLang`. */
  text: ReactNode;
  onNext: () => void;
  /** Typed answers to compare with the solution when wrong; skipped ("Nie wiem") and empty ones are left out. */
  comparisons?: AnswerComparison[];
};

/** Takes focus without the browser's jump, then scrolls only as far as needed (smoothly unless motion is reduced). */
function NextButton({ describedBy, onNext }: { describedBy: string; onNext: () => void }) {
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const isReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    button.current?.focus({ preventScroll: true });
    button.current?.scrollIntoView({ block: "nearest", behavior: isReduced ? "auto" : "smooth" });
  }, []);
  return (
    <button
      ref={button}
      type="button"
      aria-describedby={describedBy}
      onClick={onNext}
      className="press min-h-[52px] scroll-mb-7 cursor-pointer rounded-md bg-accent text-[1.0625rem] font-semibold text-accent-ink"
    >
      Dalej
    </button>
  );
}

/** Extra to the title, never instead of it: a tick for a right answer, an arrow back for "this one returns". */
function VerdictIcon({ isCorrect }: { isCorrect: boolean }) {
  const Icon = isCorrect ? Check : RotateCcw;
  return (
    <span aria-hidden className={`grid size-8 flex-none animate-celebrate place-items-center rounded-full ${isCorrect ? "bg-ok-soft text-ok" : "bg-rev-soft text-rev"}`}>
      <Icon size={18} strokeWidth={2.5} />
    </span>
  );
}

/**
 * Calm feedback after an answer, never a red alarm; "Prawie." only when the answer was a typo away.
 * It lands in the frame's live region (announced by a screen reader) and "Dalej", which takes focus, is described by the result.
 */
export function Feedback({ isCorrect, isClose = false, isTypo = false, text, onNext, comparisons = [] }: FeedbackProps) {
  const slot = useContext(FeedbackSlot);
  const titleId = useId();
  const textId = useId();
  // "Dalej" has the focus, but one click elsewhere takes it away; Enter still moves on.
  useGameKeys((key) => {
    if (key !== "Enter") return false;
    onNext();
    return true;
  });
  if (!slot) return null;
  const title = isCorrect ? (isTypo ? "Prawie." : "Dobrze.") : isClose ? "Prawie." : "Jeszcze nie.";
  const shown = isCorrect && !isTypo ? [] : comparisons.filter(({ given }) => given.trim() && given !== SKIPPED_ANSWER);
  return createPortal(
    <div className="flex animate-enter flex-col gap-3.5 rounded-lg border border-line bg-surface p-4">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2.5">
          <VerdictIcon isCorrect={isCorrect} />
          <strong id={titleId} className="font-display text-xl font-bold">
            {title}
          </strong>
        </div>
        {shown.map((comparison, index) => (
          <AnswerDiffView key={index} {...comparison} />
        ))}
        {text ? (
          <span id={textId} className="text-ink-2">
            {text}
          </span>
        ) : null}
      </div>
      <NextButton describedBy={text ? `${titleId} ${textId}` : titleId} onNext={onNext} />
    </div>,
    slot,
  );
}
