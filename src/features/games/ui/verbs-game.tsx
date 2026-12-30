"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { closestAnswer } from "@/lib/answer-diff";
import { verbHint } from "../logic/hints";
import { checkVerb, type VerbQuestion } from "../logic/verbs";
import { SKIPPED_ANSWER } from "../types";
import { AnswerActions } from "./answer-actions";
import type { AnswerComparison } from "./answer-diff-view";
import { Feedback } from "./feedback";
import { GameFrame } from "./game-frame";
import { InLang, Prompt } from "./game-frame-parts";
import { ENTER_HINT } from "./key-hints";
import { HintButton } from "./hint-button";
import { RoundSummary } from "./round-summary";
import { fieldClass, fieldVerdictClass, type GameProps } from "./shared";
import { useRound } from "./use-round";

type Verdict = ReturnType<typeof checkVerb>;

const SKIPPED: Verdict = { isPastCorrect: false, isParticipleCorrect: false, isCorrect: false };

/** Each wrong form the student typed, against the closest accepted form ("was/were" → "was" or "were"). */
function wrongForms(question: VerbQuestion, verdict: Verdict, past: string, participle: string, lang: string): AnswerComparison[] {
  const forms = [
    { given: past.trim(), expected: question.past, isCorrect: verdict.isPastCorrect },
    { given: participle.trim(), expected: question.pastParticiple, isCorrect: verdict.isParticipleCorrect },
  ];
  return forms
    .filter((form) => !form.isCorrect && form.given)
    .map((form) => ({ given: form.given, correct: closestAnswer(form.given, form.expected.split("/")), lang }));
}

export function VerbsGame({ questions, subject, ctx, exitHref, summary }: GameProps & { questions: VerbQuestion[] }) {
  const round = useRound(questions.length, ctx);
  const [past, setPast] = useState("");
  const [participle, setParticiple] = useState("");
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const pastField = useRef<HTMLInputElement>(null);
  // The input stays mounted between verbs, so "Dalej" has to put the caret back by hand.
  useEffect(() => {
    pastField.current?.focus();
  }, [round.index]);
  const [isSkipped, setSkipped] = useState(false);
  const [isHintShown, setHintShown] = useState(false);
  if (round.isFinished) return <RoundSummary {...summary} subject={subject} results={round.results} />;

  const question = questions[round.index];
  const solution = `${question.base} – ${question.past} – ${question.pastParticiple}`;
  const canCheck = Boolean(past.trim() && participle.trim());

  function record(result: Verdict, given?: string) {
    setVerdict(result);
    round.answer({ key: question.itemId, itemId: question.itemId, label: question.base, solution, isCorrect: result.isCorrect, given, usedHint: isHintShown, promptLang: subject.frontLang, answerLang: subject.frontLang });
  }

  function check(event: FormEvent) {
    event.preventDefault();
    if (verdict || !canCheck) return;
    const result = checkVerb(question, past, participle);
    record(result, result.isCorrect ? undefined : `${past.trim()}, ${participle.trim()}`);
  }

  function skip() {
    if (verdict) return;
    setSkipped(true);
    record(SKIPPED, SKIPPED_ANSWER);
  }

  function goNext() {
    setPast("");
    setParticiple("");
    setVerdict(null);
    setSkipped(false);
    setHintShown(false);
    round.next();
  }

  const formClass = (isFormCorrect: boolean | undefined) => `${fieldClass} ${fieldVerdictClass(isSkipped ? null : isFormCorrect)}`;

  return (
    <GameFrame exitHref={exitHref} segments={round.segments} results={round.results} position={round.index + 1} keyHints={ENTER_HINT}>
      <div className="flex flex-col gap-3">
        <Prompt label="Podaj II i III formę" hint={question.pl} lang={subject.frontLang}>
          {question.base}
        </Prompt>
        {!verdict || isHintShown ? <HintButton hint={verbHint(question)} isShown={isHintShown} onShow={() => setHintShown(true)} /> : null}
      </div>
      <form onSubmit={check} className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1 text-[0.8125rem] font-semibold">
            II forma (past simple)
            <input ref={pastField} id="verb-past" className={formClass(verdict?.isPastCorrect)} value={past} onChange={(event) => setPast(event.target.value)} readOnly={verdict !== null} autoFocus lang={subject.frontLang} autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} />
          </label>
          <label className="flex flex-col gap-1 text-[0.8125rem] font-semibold">
            III forma (past participle)
            <input id="verb-participle" className={formClass(verdict?.isParticipleCorrect)} value={participle} onChange={(event) => setParticiple(event.target.value)} readOnly={verdict !== null} lang={subject.frontLang} autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} />
          </label>
        </div>
        {verdict ? null : <AnswerActions canCheck={canCheck} onSkip={skip} />}
      </form>
      {verdict ? (
        <Feedback
          isCorrect={verdict.isCorrect}
          isClose={verdict.isPastCorrect || verdict.isParticipleCorrect}
          text={<InLang lang={subject.frontLang}>{solution}</InLang>}
          comparisons={isSkipped ? [] : wrongForms(question, verdict, past, participle, subject.frontLang)}
          onNext={goNext}
        />
      ) : null}
    </GameFrame>
  );
}
