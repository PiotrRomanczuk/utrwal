"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Timer, X } from "lucide-react";
import type { MaturaItemView } from "@/db/queries/matura";
import { recordMaturaAnswer } from "../actions";
import { checkAnswer, type CheckResult } from "../check";
import { clock } from "../labels";
import { ItemPrompt } from "./item-prompt";
import { SheetResult } from "./sheet-result";

type Props = { token: string; items: MaturaItemView[]; hasDyslexia: boolean; title: string; goalSeconds: number; exitHref: string };

/** Counts up, never down: past the goal it shows the overrun calmly, without a red alarm. */
function Stopwatch({ seconds, goal }: { seconds: number; goal: number }) {
  const over = seconds - goal;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[0.9375rem] transition-colors duration-(--motion-slow) ${over > 0 ? "border-rev text-rev" : "border-line-strong"}`} aria-live="off">
      <Timer size={16} aria-hidden />
      {over > 0 ? `+${clock(over)}` : clock(seconds)}
    </span>
  );
}

export function SheetSession({ token, items, hasDyslexia, title, goalSeconds, exitHref }: Props) {
  const [answers, setAnswers] = useState<string[]>(() => items.map(() => ""));
  const [seconds, setSeconds] = useState(0);
  const [results, setResults] = useState<CheckResult[] | null>(null);

  useEffect(() => {
    if (results) return;
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [results]);

  function finish() {
    const checked = items.map((item, index) => checkAnswer(item, answers[index], hasDyslexia));
    setResults(checked);
    items.forEach((item, index) => {
      if (answers[index].trim()) void recordMaturaAnswer(token, { itemId: item.id, answer: answers[index], mode: "sheet" });
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <>
      <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-line bg-surface px-3 py-1.5">
        <Link href={exitHref} aria-label="Wyjdź z arkusza" className="flex min-h-11 items-center rounded-md px-1.5 text-ink">
          <X size={22} aria-hidden />
        </Link>
        <span className="min-w-0 flex-1 truncate text-[0.9375rem] font-semibold">{title}</span>
        <Stopwatch seconds={seconds} goal={goalSeconds} />
      </header>
      {results ? (
        <SheetResult items={items} answers={answers} results={results} seconds={seconds} goalSeconds={goalSeconds} exitHref={exitHref} />
      ) : (
        <main className="mx-auto flex w-full max-w-[720px] flex-1 flex-col gap-10 px-5 pb-12 pt-7">
          <p className="text-[0.9375rem] text-ink-2">Rozwiąż wszystko, potem sprawdź. Cel: {clock(goalSeconds)}, ale liczy się poprawność, nie wyścig.</p>
          {items.map((item, index) => (
            <section key={item.id} data-live-item={item.id} className="flex flex-col gap-3 border-t border-line pt-6">
              <span className="font-mono text-[0.875rem] font-semibold">{item.number}</span>
              <ItemPrompt
                item={item}
                answer={answers[index]}
                onAnswer={(value) => setAnswers((list) => list.map((old, i) => (i === index ? value : old)))}
                state="typing"
                isLocked={false}
                inputId={`sheet-${item.id}`}
              />
            </section>
          ))}
          <button type="button" onClick={finish} className="press min-h-[52px] cursor-pointer rounded-md bg-accent text-[1.0625rem] font-semibold text-accent-ink">
            Sprawdź arkusz
          </button>
        </main>
      )}
    </>
  );
}
