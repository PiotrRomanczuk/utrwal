import { Check, RotateCcw } from "lucide-react";
import type { RoundResult } from "../types";
import { InLang } from "./game-frame-parts";
import { KeyHints, type KeyHint } from "./key-hints";

const panelClass = "rounded-lg border border-line bg-surface p-4";

function Count({ value, label, className = "" }: { value: number; label: string; className?: string }) {
  return (
    <div>
      <dd className={`font-display text-3xl font-extrabold leading-none ${className}`}>{value}</dd>
      <dt className="mt-1 text-[0.8125rem] text-ink-2">{label}</dt>
    </div>
  );
}

type ScoreProps = { results: readonly RoundResult[]; total: number; keyHints?: readonly KeyHint[] };

/** Beside the question on a wide screen: the score so far and the keys that play the game. */
export function RoundScore({ results, total, keyHints }: ScoreProps) {
  const good = results.filter((result) => result.isCorrect).length;
  return (
    <div className="flex flex-col gap-5">
      <section aria-label="Wynik rundy" className={`hidden xl:block ${panelClass}`}>
        <dl className="grid grid-cols-3 gap-2">
          <Count value={good} label="dobrze" className="text-ok" />
          <Count value={results.length - good} label="do powtórki" className="text-rev" />
          <Count value={Math.max(0, total - results.length)} label="zostało" />
        </dl>
      </section>
      {keyHints ? <KeyHints hints={keyHints} /> : null}
    </div>
  );
}

/** Beside the question on a wide screen: what was asked before and its right answer, newest first. */
export function RoundHistory({ results }: { results: readonly RoundResult[] }) {
  return (
    <section aria-label="Przebieg rundy" className={`max-h-[calc(100dvh-10rem)] overflow-y-auto ${panelClass}`}>
      <h2 className="label-mono text-[0.8125rem]">W tej rundzie</h2>
      {results.length ? (
        <ol className="mt-3 flex flex-col divide-y divide-line">
          {results.toReversed().map((result) => (
            <li key={result.key} className="flex gap-2.5 py-2.5 first:pt-0 last:pb-0">
              {result.isCorrect ? <Check size={16} strokeWidth={3} aria-label="Dobrze" className="mt-1 flex-none text-ok" /> : <RotateCcw size={16} strokeWidth={2.5} aria-label="Do powtórki" className="mt-1 flex-none text-rev" />}
              <div className="min-w-0 text-[0.9375rem] leading-snug [overflow-wrap:anywhere]">
                <div className="font-semibold">
                  <InLang lang={result.promptLang}>{result.label}</InLang>
                </div>
                <div className="text-ink-2">
                  <InLang lang={result.answerLang}>{result.solution}</InLang>
                </div>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-2 text-[0.9375rem] text-ink-2">Tu zbiorą się pytania, które masz już za sobą, razem z odpowiedziami.</p>
      )}
    </section>
  );
}
