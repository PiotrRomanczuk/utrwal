"use client";

import { useState } from "react";
import { buttonClass } from "@/components/ui/button";
import { ProgressSegments, type SegmentState } from "@/components/ui/progress-segments";
import { AnswerOption } from "@/features/games/ui/shared";
import type { PublicQuestion } from "../bank";
import type { PlacementAnswer } from "../scoring";

type Props = { questions: PublicQuestion[]; answeredBefore: number; isBusy: boolean; onDone: (answers: PlacementAnswer[]) => void };

const KEYS = ["A", "B", "C", "D"];
const MAX_QUESTIONS = 15;

/** One level: three questions, one tap each. No verdict per question; the server grades the level. */
export function QuestionStep({ questions, answeredBefore, isBusy, onDone }: Props) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<PlacementAnswer[]>([]);
  const entry = questions[index];

  function pick(answer: string) {
    if (isBusy) return;
    const all = [...answers, { id: entry.id, answer }];
    if (index + 1 === questions.length) return onDone(all);
    setAnswers(all);
    setIndex(index + 1);
  }

  const position = answeredBefore + index;
  const segments = Array.from({ length: MAX_QUESTIONS }, (_, at): SegmentState => (at < position ? "done" : at === position ? "current" : "todo"));
  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <div className="label-mono text-[0.8125rem]">
          Poziom {entry.level} · {entry.skill === "grammar" ? "gramatyka" : "słownictwo"}
        </div>
        <ProgressSegments segments={segments} position={position + 1} />
      </div>
      <div>
        <div className="label-mono text-[0.8125rem]">Wybierz, co pasuje w lukę</div>
        <p lang="en" className="mt-2 font-display text-[1.625rem] font-bold leading-[1.25] tracking-[-0.01em] text-balance">
          {entry.prompt}
        </p>
      </div>
      <div className="flex flex-col gap-2.5">
        {entry.options.map((option, at) => (
          <AnswerOption key={`${entry.id}-${option}`} lang="en" keyLabel={KEYS[at]} text={option} state="default" isDisabled={isBusy} onClick={() => pick(option)} />
        ))}
      </div>
      <button type="button" disabled={isBusy} onClick={() => pick("")} className={buttonClass("text", "student", "self-start")}>
        Nie wiem
      </button>
    </section>
  );
}
