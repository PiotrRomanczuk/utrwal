"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { preferredAnswer } from "@/lib/answer-diff";
import { isAnswerCorrect, isNearMiss } from "@/lib/answers";
import { gapCopy } from "../logic/gap-copy";
import { gapHint } from "../logic/hints";
import { SKIPPED_ANSWER, type Question } from "../types";
import { AnswerActions } from "./answer-actions";
import { Feedback } from "./feedback";
import { GameFrame } from "./game-frame";
import { InLang, QuestionEnter } from "./game-frame-parts";
import { ENTER_HINT } from "./key-hints";
import { HintButton } from "./hint-button";
import { RoundSummary } from "./round-summary";
import { fieldClass, fieldVerdictClass, type GameProps } from "./shared";
import { useRound } from "./use-round";

/** A sentence to fix starts in the field, so the student edits one word instead of retyping it. */
const startValue = (question: Question | undefined) => (question?.type === "fix" ? question.prompt : "");

const FIX_HELP = "Zmień tylko to, co jest źle, resztę zdania zostaw.";

export function GapsGame({ questions, subject, ctx, exitHref, summary }: GameProps & { questions: Question[] }) {
  const round = useRound(questions.length, ctx);
  const [value, setValue] = useState(() => startValue(questions[0]));
  const [verdict, setVerdict] = useState<boolean | null>(null);
  const field = useRef<HTMLInputElement>(null);
  // The input stays mounted between questions, so "Dalej" has to put the caret back by hand.
  useEffect(() => {
    field.current?.focus();
  }, [round.index]);
  const [isSkipped, setSkipped] = useState(false);
  const [isHintShown, setHintShown] = useState(false);
  if (round.isFinished) return <RoundSummary {...summary} subject={subject} results={round.results} />;

  const question = questions[round.index];
  const solution = question.answers[0];
  const isGap = question.type === "gap";
  const gap = gapCopy(question.answers);
  const canCheck = Boolean(value.trim()) && (isGap || value.trim() !== question.prompt.trim());

  function record(isCorrect: boolean, given?: string) {
    setVerdict(isCorrect);
    round.answer({ key: question.id, exerciseId: question.id, label: question.prompt, solution, isCorrect, given, usedHint: isHintShown, promptLang: subject.questionLang, answerLang: subject.questionLang });
  }

  function check(event: FormEvent) {
    event.preventDefault();
    if (verdict !== null || !canCheck) return;
    const isCorrect = isAnswerCorrect(value, question.answers);
    record(isCorrect, isCorrect ? undefined : value.trim());
  }

  function skip() {
    if (verdict !== null) return;
    setSkipped(true);
    record(false, SKIPPED_ANSWER);
  }

  function goNext() {
    setValue(startValue(questions[round.index + 1]));
    setVerdict(null);
    setSkipped(false);
    setHintShown(false);
    round.next();
  }

  const comparisons = isSkipped ? [] : [{ given: value.trim(), correct: preferredAnswer(value, question.answers), lang: subject.questionLang }];
  const feedbackText =
    isSkipped || question.explanation ? (
    <>
      {isSkipped ? (
        <>
          Poprawnie: <InLang lang={subject.questionLang}>{solution}</InLang>
        </>
      ) : null}
      {isSkipped && question.explanation ? " · " : null}
      {question.explanation}
    </>
  ) : null;

  return (
    <GameFrame exitHref={exitHref} segments={round.segments} results={round.results} position={round.index + 1} keyHints={ENTER_HINT}>
      <QuestionEnter>
        <div className="label-mono text-[0.8125rem]">{isGap ? gap.heading : "Popraw zdanie"}</div>
        <p lang={subject.questionLang} className="mt-2 font-display text-[1.75rem] font-bold leading-[1.2] tracking-[-0.01em] text-balance">{question.prompt}</p>
        {verdict === null || isHintShown ? (
          <div className="mt-3">
            <HintButton hint={gapHint(question)} isShown={isHintShown} onShow={() => setHintShown(true)} />
          </div>
        ) : null}
      </QuestionEnter>
      <form onSubmit={check} className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <label className="flex flex-col gap-1 text-[0.8125rem] font-semibold">
            {isGap ? "Twoja odpowiedź" : "Poprawne zdanie"}
            <input
              ref={field}
              id="gap-answer"
              className={`${fieldClass} ${fieldVerdictClass(isSkipped ? null : verdict)}`}
              value={value}
              onChange={(event) => setValue(event.target.value)}
              readOnly={verdict !== null}
              aria-describedby="gap-help"
              autoFocus
              lang={subject.questionLang}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
            />
          </label>
          <p id="gap-help" className="text-[0.8125rem] text-ink-2">
            {isGap ? gap.help : FIX_HELP}
          </p>
        </div>
        {verdict === null ? <AnswerActions canCheck={canCheck} onSkip={skip} /> : null}
      </form>
      {verdict !== null ? (
        <Feedback
          isCorrect={verdict}
          isClose={!verdict && !isSkipped && isNearMiss(value, question.answers)}
          text={feedbackText}
          comparisons={comparisons}
          onNext={goNext}
        />
      ) : null}
    </GameFrame>
  );
}
