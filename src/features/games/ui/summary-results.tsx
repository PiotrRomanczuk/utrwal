import type { RoundResult } from "../types";
import { InLang } from "./game-frame-parts";

function hasHint(result: RoundResult): boolean {
  return result.usedHint === true;
}

function HintBadge() {
  return <span className="rounded-full bg-rev-soft px-2 py-px text-xs font-semibold text-rev">z podpowiedzią</span>;
}

export function ReviewList({ results }: { results: RoundResult[] }) {
  return (
    <section className="stagger-enter">
      <h2 className="section-title text-xl">Do powtórki</h2>
      {results.map((result) => (
        <div key={result.key} className="flex flex-col gap-0.5 border-b border-line py-3.5">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <strong lang={result.promptLang} className="text-lg font-semibold">{result.label}</strong>
            <span lang={result.answerLang}>{result.solution}</span>
            {result.tries && result.tries > 1 ? <span className="text-sm text-ink-2">za {result.tries}. próbą</span> : null}
            {hasHint(result) ? <HintBadge /> : null}
          </div>
          {result.given ? (
            <div className="text-sm text-ink-2">
              Twoja odpowiedź: <span lang={result.givenLang ?? result.answerLang} className="line-through">{result.given}</span>
            </div>
          ) : null}
        </div>
      ))}
    </section>
  );
}

export function GoodList({ results }: { results: RoundResult[] }) {
  return (
    <section>
      <h2 className="mb-2.5 font-display text-base font-bold text-ink-2">Dobrze</h2>
      <div className="flex flex-wrap gap-1.5 stagger-enter">
        {results.map((result) => (
          <span
            key={result.key}
            className="inline-flex items-center gap-1.5 rounded-[6px] border border-line bg-surface px-2.5 py-[3px] text-[0.9375rem]"
          >
            <InLang lang={result.promptLang}>{result.label}</InLang>
            {hasHint(result) ? <HintBadge /> : null}
          </span>
        ))}
      </div>
    </section>
  );
}
