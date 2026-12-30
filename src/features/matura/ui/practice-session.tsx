"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { ProgressSegments, type SegmentState } from "@/components/ui/progress-segments";
import type { MaturaItemView } from "@/db/queries/matura";
import { recordMaturaAnswer } from "../actions";
import { checkAnswer, isPassing, type CheckResult } from "../check";
import { ItemPrompt, sourceLabel } from "./item-prompt";
import { SessionSummary, type Outcome } from "./session-summary";
import { VerdictPanel } from "./verdict-panel";

type Props = {
  token: string;
  items: MaturaItemView[];
  hasDyslexia: boolean;
  title: string;
  exitHref: string;
  unit: { id: string; passed: number; attempts: number };
};

export function PracticeSession({ token, items, hasDyslexia, title, exitHref, unit }: Props) {
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState<CheckResult | null>(null);
  const [outcomes, setOutcomes] = useState<Outcome[]>([]);
  const [shakes, setShakes] = useState(0);
  const panelRef = useRef<HTMLDivElement>(null);

  if (index >= items.length) {
    const restart = () => {
      setIndex(0);
      setOutcomes([]);
      setAnswer("");
      setResult(null);
      window.scrollTo({ top: 0 });
    };
    return <SessionSummary outcomes={outcomes} unit={unit} exitHref={exitHref} onRestart={restart} />;
  }
  const item = items[index];

  function check() {
    if (!answer.trim() || result) return;
    const outcome = checkAnswer(item, answer, hasDyslexia);
    setResult(outcome);
    setOutcomes((list) => [...list, { item, answer, result: outcome }]);
    if (!isPassing(outcome.verdict)) setShakes((count) => count + 1);
    void recordMaturaAnswer(token, { itemId: item.id, answer, mode: "practice" });
    // Bring the verdict into view without pushing the question off the screen.
    requestAnimationFrame(() => panelRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }));
  }

  function next() {
    setIndex((value) => value + 1);
    setAnswer("");
    setResult(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const segments: SegmentState[] = items.map((_, i) =>
    i < outcomes.length ? (isPassing(outcomes[i].result.verdict) ? "done" : "review") : i === index ? "current" : "todo",
  );
  const state = result ? (isPassing(result.verdict) ? "ok" : "bad") : "typing";

  return (
    <>
      <header className="flex items-center gap-3 border-b border-line bg-surface px-3 py-1.5">
        <Link href={exitHref} aria-label="Zakończ sesję" className="press flex min-h-11 flex-none items-center rounded-md px-1.5 text-ink">
          <X size={22} aria-hidden />
        </Link>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="truncate text-[0.875rem] font-semibold">{title}</span>
          <ProgressSegments segments={segments} position={Math.min(index + 1, items.length)} />
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-[680px] flex-1 flex-col gap-6 px-5 pb-10 pt-7">
        <form
          key={item.id}
          data-live-item={item.id}
          className="flex animate-enter flex-col gap-6"
          onSubmit={(event) => {
            event.preventDefault();
            check();
          }}
        >
          <div className="label-mono">{sourceLabel(item)}</div>
          <div key={shakes} className={state === "bad" ? "animate-shake" : ""}>
            <ItemPrompt item={item} answer={answer} onAnswer={setAnswer} state={state} isLocked={Boolean(result)} inputId={`answer-${item.id}`} expected={result?.expected} />
          </div>
          {result ? null : (
            <button type="submit" disabled={!answer.trim()} className="press min-h-[52px] cursor-pointer rounded-md bg-accent text-[1.0625rem] font-semibold text-accent-ink disabled:cursor-not-allowed disabled:bg-sunken disabled:text-ink-2">
              Sprawdź
            </button>
          )}
        </form>
        {result ? (
          <div ref={panelRef} className={isPassing(result.verdict) ? "animate-pop" : ""}>
            <VerdictPanel result={result} given={answer} nationalPct={item.nationalPct} sheet={item.sheet}>
              <button type="button" onClick={next} className="press min-h-[52px] cursor-pointer rounded-md bg-accent text-[1.0625rem] font-semibold text-accent-ink">
                {index + 1 < items.length ? "Dalej" : "Zakończ sesję"}
              </button>
            </VerdictPanel>
          </div>
        ) : null}
      </main>
    </>
  );
}
