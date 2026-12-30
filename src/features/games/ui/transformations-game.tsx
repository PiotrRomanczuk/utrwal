"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useTrack } from "@/features/events/tracking";
import { preferredAnswer } from "@/lib/answer-diff";
import { MAX_GAP_WORDS, countWords, formatClock, isKeywordGiven, judgeTransformation, summarisePace, type TransformationQuestion } from "../logic/transformations";
import { SKIPPED_ANSWER } from "../types";
import { AnswerActions } from "./answer-actions";
import { Feedback } from "./feedback";
import { GameFrame } from "./game-frame";
import { InLang } from "./game-frame-parts";
import { ENTER_HINT } from "./key-hints";
import { RoundSummary } from "./round-summary";
import { fieldClass, fieldVerdictClass, type GameProps } from "./shared";
import { PaceCard, TransformationPrompt } from "./transformation-parts";
import { useRound } from "./use-round";
import { useStopwatch } from "./use-stopwatch";

export function TransformationsGame({ questions, subject, ctx, exitHref, summary, hasDyslexia = false }: GameProps & { questions: TransformationQuestion[] }) {
  const round = useRound(questions.length, ctx);
  const track = useTrack();
  const [value, setValue] = useState("");
  const [verdict, setVerdict] = useState<boolean | null>(null);
  const [isSkipped, setSkipped] = useState(false);
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const [taken, setTaken] = useState(0);
  const seconds = useStopwatch(startedAt, setStartedAt, verdict === null && !round.isFinished);
  const field = useRef<HTMLInputElement>(null);
  // The input stays mounted between questions, so "Dalej" has to put the caret back by hand.
  useEffect(() => {
    field.current?.focus();
  }, [round.index]);

  if (round.isFinished) {
    const pace = summarisePace(round.results);
    return (
      <RoundSummary {...summary} subject={subject} results={round.results}>
        {pace ? <PaceCard pace={pace} lang={subject.questionLang} /> : null}
      </RoundSummary>
    );
  }

  const question = questions[round.index];
  const words = countWords(value);
  const isTooLong = words > MAX_GAP_WORDS;
  const canCheck = words > 0;

  function record(isCorrect: boolean, given?: string) {
    const elapsed = Math.min(7200, Math.round((Date.now() - startedAt) / 1000));
    setTaken(elapsed);
    setVerdict(isCorrect);
    round.answer({ key: question.exerciseId, exerciseId: question.exerciseId, label: question.source, solution: question.answers[0], isCorrect, given, seconds: elapsed, promptLang: subject.questionLang, answerLang: subject.questionLang });
    track("item_timed", { game: ctx.game, exerciseId: question.exerciseId, seconds: elapsed, isCorrect }, ctx.lessonId);
  }

  function check(event: FormEvent) {
    event.preventDefault();
    if (verdict !== null || !canCheck) return;
    const { isCorrect, isClose } = judgeTransformation(question, value, hasDyslexia);
    record(isCorrect, isCorrect && !isClose ? undefined : value.trim());
  }

  function skip() {
    if (verdict !== null) return;
    setSkipped(true);
    record(false, SKIPPED_ANSWER);
  }

  function goNext() {
    setValue("");
    setVerdict(null);
    setSkipped(false);
    setStartedAt(Date.now());
    round.next();
  }

  // A typo that the matura check accepts is correct here too, shown as "Prawie." with the right spelling.
  const judged = verdict !== null && !isSkipped ? judgeTransformation(question, value, hasDyslexia) : null;
  const isTypo = verdict === true && judged?.isClose === true;
  const notes = [isTypo ? "Zaliczone: literówka nie liczy się jako błąd." : null, question.explanation].filter(Boolean).join(" · ");

  return (
    <GameFrame exitHref={exitHref} segments={round.segments} results={round.results} position={round.index + 1} keyHints={ENTER_HINT}>
      <div>
        <div className="flex items-baseline justify-between gap-3">
          <div className="label-mono text-[0.8125rem]">Transformacja · zadanie 8</div>
          <div className="font-mono text-[0.9375rem] text-ink-2">
            <span className="sr-only">Czas tego zdania, bez limitu: </span>
            <span data-testid="stopwatch">{formatClock(seconds)}</span>
          </div>
        </div>
        <TransformationPrompt question={question} lang={subject.questionLang} />
      </div>
      <form onSubmit={check} className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <label className="flex flex-col gap-1 text-[0.8125rem] font-semibold">
            Brakujący fragment
            <input
              ref={field}
              lang={subject.questionLang}
              className={`${fieldClass} ${fieldVerdictClass(isSkipped ? null : verdict)}`}
              value={value}
              onChange={(event) => setValue(event.target.value)}
              readOnly={verdict !== null}
              aria-describedby="transformation-help"
              autoFocus
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
            />
          </label>
          <p id="transformation-help" className="text-[0.8125rem] text-ink-2">
            {isKeywordGiven(question) ? `Słowo ${question.keyword} już stoi w zdaniu.` : `Użyj słowa ${question.keyword} bez zmiany formy.`} Najwyżej {MAX_GAP_WORDS} słów <span className="whitespace-nowrap">(masz {words}).</span>
          </p>
          <p aria-live="polite" className="text-[0.8125rem] font-semibold text-ink">
            {isTooLong ? `Masz ${words} słów. Na maturze w lukę wchodzi najwyżej ${MAX_GAP_WORDS}, razem ze słowem kluczem.` : null}
          </p>
        </div>
        {verdict === null ? <AnswerActions canCheck={canCheck} onSkip={skip} /> : null}
      </form>
      {verdict !== null ? (
        <Feedback
          isCorrect={verdict}
          isClose={!verdict && judged?.isClose === true}
          isTypo={isTypo}
          text={
            <>
              {`Czas: ${formatClock(taken)}`}
              {isSkipped ? <>{" · Poprawnie: "}<InLang lang={subject.questionLang}>{question.answers[0]}</InLang></> : null}
              {notes ? ` · ${notes}` : null}
            </>
          }
          comparisons={isSkipped ? [] : [{ given: value.trim(), correct: preferredAnswer(value, question.answers), lang: subject.questionLang }]}
          onNext={goNext}
        />
      ) : null}
    </GameFrame>
  );
}
