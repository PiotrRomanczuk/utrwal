import type { ReactNode } from "react";
import type { PlacementOutcome } from "../actions";
import { BEGINNER, LEVEL_COPY } from "../copy";

/** The result: one level, the score and the questions to look at again. */
export function ResultView({ outcome, children }: { outcome: PlacementOutcome; children: ReactNode }) {
  const copy = outcome.level ? LEVEL_COPY[outcome.level] : BEGINNER;
  return (
    <section className="flex flex-col gap-7">
      <div className="rounded-lg border-[1.5px] border-ink bg-hl px-6 py-6 text-hl-ink">
        <div className="label-mono">Twój wynik</div>
        <div className="mt-1 font-display text-display font-extrabold tracking-[-0.025em]">
          {outcome.level ?? "Start"} <span className="text-h2 font-bold">· {copy.name}</span>
        </div>
        <p className="mt-2 max-w-2xl text-pretty">{copy.text}</p>
        <p className="mt-3 font-mono text-[0.8125rem]">
          {outcome.correct}/{outcome.answered} dobrze
        </p>
      </div>
      {outcome.mistakes.length ? (
        <div className="flex flex-col gap-2">
          <h3 className="section-title text-h3">Do powtórki</h3>
          <ul className="flex flex-col divide-y divide-line rounded-lg border border-line bg-surface">
            {outcome.mistakes.map((mistake) => (
              <li key={mistake.prompt} className="flex flex-col gap-0.5 px-4 py-3">
                <span lang="en">{mistake.prompt}</span>
                <span className="text-[0.9375rem] text-ink-2">
                  {mistake.given ? (
                    <>
                      <s lang="en">{mistake.given}</s> →{" "}
                    </>
                  ) : null}
                  <span lang="en" className="font-semibold text-ok">
                    {mistake.correct}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {children}
    </section>
  );
}
