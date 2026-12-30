"use client";

import { useEffect, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Lock, RotateCcw } from "lucide-react";
import { StatusBadge } from "@/components/ui/status-badge";
import { BackHeader } from "@/features/student/headers";
import type { Subject } from "../subject";
import type { RoundResult } from "../types";
import { PerfectBurst } from "./perfect-burst";
import type { SummaryProps } from "./shared";
import { GoodList, ReviewList } from "./summary-results";

type Props = SummaryProps & { subject: Subject; results: RoundResult[]; /** Shown under the score, e.g. the time of a timed round. */ children?: ReactNode };

const primaryClass =
  "press flex min-h-[52px] flex-[1_1_200px] cursor-pointer items-center justify-center gap-2 rounded-md bg-accent text-[1.0625rem] font-semibold text-accent-ink";
const secondaryClass =
  "press flex min-h-[52px] flex-[1_1_200px] cursor-pointer items-center justify-center gap-2 rounded-md border-[1.5px] border-line-strong bg-surface text-[1.0625rem] font-semibold";

function reviewNote(count: number, allGood: string): string {
  if (count === 0) return allGood;
  if (count === 1) return "Jedna rzecz wróci jutro do powtórki.";
  return `Do powtórki jutro: ${count}.`;
}

/** Mistakes are retried after some forgetting, not straight away (FB-7); the lock is enforced on the server too. */
function RetryLockedNote() {
  return (
    <div className="flex gap-2.5 rounded-md border border-dashed border-line-strong bg-sunken px-3.5 py-3 text-ink-2">
      <Lock size={16} className="mt-0.5 shrink-0" aria-hidden />
      <div>
        <div className="font-semibold">Powtórz błędne: od jutra</div>
        <p className="text-sm text-pretty">Wróć do nich, gdy zdążysz je trochę zapomnieć. Jutro będą w powtórce dnia.</p>
      </div>
    </div>
  );
}

export function RoundSummary({ subject, title, results, pickerHref, backHref, backLabel, retryHref, next, note, children }: Props) {
  const router = useRouter();
  const [isRestarting, startRestart] = useTransition();
  // The last question often leaves the page scrolled down, which would hide the score.
  useEffect(() => {
    // Braces matter: newer Chrome returns a Promise here, which React would take for a cleanup function.
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);
  const review = results.filter((result) => !result.isCorrect);
  const good = results.filter((result) => result.isCorrect);
  const hasRetryNote = !next && Boolean(retryHref) && review.some((result) => result.itemId ?? result.exerciseId);

  return (
    <>
      <BackHeader href={pickerHref} label="Ćwiczenia" />
      <main className="mx-auto flex w-full max-w-[640px] flex-col gap-7 px-5 pb-14 pt-8 lg:max-w-[840px] xl:max-w-[1120px]">
        <div>
          <div className="label-mono text-[0.8125rem]">{title} · koniec rundy</div>
          <div className="relative isolate mt-1.5 w-fit animate-celebrate font-display text-[5.5rem] font-extrabold leading-[0.9] tracking-[-0.04em]">
            {good.length}
            <span className="text-ink-2">/{results.length}</span>
            {results.length > 0 && !review.length ? <PerfectBurst /> : null}
          </div>
          <p className="mt-3 text-[1.0625rem] text-pretty">{note ?? reviewNote(review.length, subject.copy.allGood)}</p>
        </div>
        <div className="flex animate-enter flex-wrap gap-2">
          <StatusBadge status="ok" label={`${good.length} dobrze`} />
          {review.length ? <StatusBadge status="review" label={`${review.length} do powtórki`} /> : null}
        </div>
        {children}
        <div className={`flex flex-col gap-7 ${review.length && good.length ? "xl:grid xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] xl:items-start xl:gap-10" : ""}`}>
          {review.length ? <ReviewList results={review} /> : null}
          {good.length ? <GoodList results={good} /> : null}
        </div>
        {hasRetryNote ? <RetryLockedNote /> : null}
        <div className="flex flex-wrap gap-2.5">
          {next ? (
            <Link href={next.href} className={primaryClass}>
              {next.label}
              <ArrowRight size={18} aria-hidden />
            </Link>
          ) : (
            <>
              <button type="button" aria-busy={isRestarting} disabled={isRestarting} onClick={() => startRestart(() => router.refresh())} className={`${primaryClass} disabled:cursor-progress`}>
                <RotateCcw size={18} aria-hidden className={isRestarting ? "motion-safe:animate-spin" : ""} />
                Jeszcze raz
              </button>
              <Link href={backHref} className={secondaryClass}>
                {backLabel}
              </Link>
            </>
          )}
        </div>
      </main>
    </>
  );
}
