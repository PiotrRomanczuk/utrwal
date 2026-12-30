import { describeMistake, diffAnswer, type DiffSegment } from "@/lib/answer-diff";

export type AnswerComparison = { given: string; correct: string; /** Language of both lines when it is not the page's (English answers). */ lang?: string };

type LineProps = { segments: DiffSegment[]; isWordLevel: boolean };

function GivenLine({ segments, isWordLevel }: LineProps) {
  const shown = segments.filter((segment) => segment.status !== "added");
  return shown.map((segment, index) => (
    <span key={index}>
      {isWordLevel && index > 0 ? " " : null}
      {segment.status === "removed" ? <del className="rounded-sm bg-bad-soft text-bad line-through">{segment.text}</del> : segment.text}
    </span>
  ));
}

function CorrectLine({ segments, isWordLevel }: LineProps) {
  const shown = segments.filter((segment) => segment.status !== "removed");
  return shown.map((segment, index) => (
    <span key={index}>
      {isWordLevel && index > 0 ? " " : null}
      {segment.status === "added" ? <ins className="rounded-sm bg-ok-soft font-semibold text-ok no-underline">{segment.text}</ins> : segment.text}
    </span>
  ));
}

/** What was typed against the correct answer, with the wrong and the missing parts marked, plus one sentence on why. */
export function AnswerDiffView({ given, correct, lang }: AnswerComparison) {
  const { unit, segments } = diffAnswer(given, correct);
  const isWordLevel = unit === "word";
  const mistake = describeMistake(given, correct);
  return (
    <div className="flex flex-col gap-1.5">
      <dl className="flex flex-col gap-1 text-[1.0625rem]">
        <dt className="label-mono text-[0.75rem]">Wpisane</dt>
        <dd lang={lang} className={`${isWordLevel ? "" : "font-mono"} [overflow-wrap:anywhere]`}>
          <GivenLine segments={segments} isWordLevel={isWordLevel} />
        </dd>
        <dt className="label-mono mt-1 text-[0.75rem]">Poprawnie</dt>
        <dd lang={lang} className={`${isWordLevel ? "" : "font-mono"} [overflow-wrap:anywhere]`}>
          <CorrectLine segments={segments} isWordLevel={isWordLevel} />
        </dd>
      </dl>
      {mistake ? <p className="text-ink">{mistake}</p> : null}
    </div>
  );
}
