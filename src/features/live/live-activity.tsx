"use client";

import { useEffect, useState } from "react";
import { Keyboard, Volume2 } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { speak } from "@/lib/speech";
import type { Played, Typed } from "./live-state";

const time = (at: number) => new Date(at).toLocaleTimeString("pl-PL");

/** Re-renders every second so a picture's age keeps counting while nothing arrives. */
export function useNow(intervalMs = 1_000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs]);
  return now;
}

/** Under the mirrored screen: what she is typing and what the page just said aloud. */
export function LiveActivity({ typed, played }: { typed: Typed | null; played: Played | null }) {
  if (!typed && !played) return null;
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-line bg-surface px-4 py-3 text-[0.9375rem]">
      {typed ? (
        <p className="flex min-w-0 items-start gap-2" aria-live="polite">
          <Keyboard size={18} className="mt-0.5 flex-none text-ink-2" aria-hidden />
          <span className="min-w-0 [overflow-wrap:anywhere]">
            <span className="text-ink-2">Wpisuje{typed.field ? ` (${typed.field})` : ""}: </span>
            <strong className="font-mono font-semibold">{typed.value || "…"}</strong>
          </span>
        </p>
      ) : null}
      {played ? (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="min-w-0 [overflow-wrap:anywhere]">
            <span className="text-ink-2">Odtworzono{played.isSlow ? " (wolno)" : ""}: </span>
            <strong className="font-semibold">{played.text}</strong>
            <span className="ml-2 font-mono text-[0.8125rem] text-ink-2">{time(played.at)}</span>
          </span>
          <button
            type="button"
            onClick={() => speak(played.text, { isSlow: played.isSlow })}
            className={buttonClass("secondary", "panel", "text-sm")}
            aria-label={`Odtwórz u siebie: ${played.text}`}
          >
            <Volume2 size={16} aria-hidden />
            Odtwórz
          </button>
        </div>
      ) : null}
    </div>
  );
}
