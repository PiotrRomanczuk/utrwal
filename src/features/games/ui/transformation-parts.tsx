import { formatClock, type summarisePace, type TransformationQuestion } from "../logic/transformations";
import { InLang, QuestionEnter } from "./game-frame-parts";

/** The sentence to rewrite, the key word and the new sentence with its gap. */
export function TransformationPrompt({ question, lang }: { question: TransformationQuestion; lang: string }) {
  return (
    <QuestionEnter>
      <p lang={lang} className="mt-2 text-xl leading-[1.35] text-pretty">
        {question.source}
      </p>
      <p className="mt-3">
        <span className="sr-only">Słowo klucz: </span>
        <strong lang={lang} className="rounded-md bg-accent-soft px-2.5 py-1 font-mono text-lg font-bold tracking-[0.04em]">
          {question.keyword}
        </strong>
      </p>
      <p lang={lang} className="mt-3 font-display text-[1.5rem] font-bold leading-[1.25] tracking-[-0.01em] text-balance">
        {question.target}
      </p>
    </QuestionEnter>
  );
}

/** Time of the whole round, shown under the score. */
export function PaceCard({ pace, lang }: { pace: NonNullable<ReturnType<typeof summarisePace>>; lang: string }) {
  return (
    <div className="rounded-lg border border-line bg-surface p-4">
      <div className="label-mono text-[0.8125rem]">Twój czas</div>
      <p className="mt-1.5 font-display text-2xl font-bold">
        {formatClock(pace.total)} <span className="text-base font-medium text-ink-2">· średnio {formatClock(pace.average)} na zdanie</span>
      </p>
      {pace.slowest ? (
        <p className="mt-2 text-sm text-ink-2 text-pretty">
          Najdłużej ({formatClock(pace.slowest.seconds)}): <InLang lang={lang}>{pace.slowest.label}</InLang>
        </p>
      ) : null}
    </div>
  );
}
