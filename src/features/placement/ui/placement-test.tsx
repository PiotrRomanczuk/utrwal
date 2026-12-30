"use client";

import { useState, useTransition, type ReactNode } from "react";
import { buttonClass } from "@/components/ui/button";
import { track } from "@/features/analytics/track";
import { trackEvent } from "@/features/stats/actions";
import { SubscribeForm } from "@/features/subscribers/subscribe-form";
import { checkStage, finishPlacement, type PlacementOutcome } from "../actions";
import type { PublicQuestion } from "../bank";
import type { PlacementAnswer } from "../scoring";
import { QuestionStep } from "./question-step";
import { ResultView } from "./result-view";

type Props = {
  /** null on the public page: nothing is saved. */
  token: string | null;
  firstStage: PublicQuestion[];
  intro: ReactNode;
  /** Shown under the result, e.g. sign-up on the public page or "back home" for a student. */
  after: ReactNode;
  /** Mailing-list form right under the result (public page only). */
  hasSubscribe?: boolean;
};

/** Climbs A1 → C1, three questions a level, until a level is failed; then the result. */
export function PlacementTest({ token, firstStage, intro, after, hasSubscribe = false }: Props) {
  const [isStarted, setStarted] = useState(false);
  const [stage, setStage] = useState(firstStage);
  const [answers, setAnswers] = useState<PlacementAnswer[]>([]);
  const [outcome, setOutcome] = useState<PlacementOutcome | null>(null);
  const [error, setError] = useState(false);
  const [isBusy, startTransition] = useTransition();

  function onStageDone(stageAnswers: PlacementAnswer[]) {
    const all = [...answers, ...stageAnswers];
    startTransition(async () => {
      const verdict = await checkStage(stage[0].level, stageAnswers);
      if (!verdict) return setError(true);
      if (verdict.next) {
        setAnswers(all);
        setStage(verdict.next);
        return;
      }
      const result = await finishPlacement(token, all);
      if (!result) return setError(true);
      if (token === null) track("test_finish", { level: result.level ?? "start" });
      setOutcome(result);
      window.scrollTo({ top: 0 });
    });
  }

  function start() {
    setStarted(true);
    if (token !== null) return;
    void trackEvent("test_start");
    track("test_start");
  }

  if (error) {
    return (
      <p role="alert" className="rounded-md border border-bad bg-bad-soft px-4 py-3">
        Coś poszło nie tak przy sprawdzaniu. Odśwież stronę i spróbuj jeszcze raz.
      </p>
    );
  }
  if (outcome) {
    return (
      <ResultView outcome={outcome}>
        {hasSubscribe ? <SubscribeForm source="placement" level={outcome.level} /> : null}
        {after}
      </ResultView>
    );
  }
  if (isStarted) return <QuestionStep key={stage[0].level} questions={stage} answeredBefore={answers.length} isBusy={isBusy} onDone={onStageDone} />;
  return (
    <section className="flex flex-col items-start gap-5">
      {intro}
      <button type="button" onClick={start} className={buttonClass("primary", "student", "text-[1.0625rem]")}>
        Zacznij test
      </button>
    </section>
  );
}
