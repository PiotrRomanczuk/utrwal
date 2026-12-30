"use client";

import { useEffect, useRef, useState } from "react";
import { plural } from "@/lib/plural";
import { isInPlace, isOrderCorrect, numbered, type OrderQuestion } from "../logic/order";
import { SKIPPED_ANSWER } from "../types";
import { AnswerActions } from "./answer-actions";
import { Feedback } from "./feedback";
import { GameFrame } from "./game-frame";
import { Prompt } from "./game-frame-parts";
import { HintButton } from "./hint-button";
import { OrderRow, type OrderVerdict } from "./order-row";
import { RoundSummary } from "./round-summary";
import type { GameProps } from "./shared";
import { useOrderList } from "./use-order-list";
import { useRound } from "./use-round";

const HINTS = [{ keys: "4 1", label: "krok 4 na miejsce 1" }, { keys: "↑ ↓", label: "przesuń wybrany krok" }, { keys: "Esc", label: "puść krok" }, { keys: "S", label: "sprawdź" }];
const STEP_FORMS = ["krok", "kroki", "kroków"] as const;
/** The server keeps at most this much of an answer. */
const GIVEN_MAX = 300;

export function OrderGame({ questions, subject, ctx, exitHref, summary }: GameProps & { questions: OrderQuestion[] }) {
  const round = useRound(questions.length, ctx);
  if (round.isFinished) return <RoundSummary {...summary} subject={subject} results={round.results} />;
  // Remounted per question, so every one starts from its own mixed-up order.
  return <OrderBoard key={round.index} question={questions[round.index]} round={round} subject={subject} exitHref={exitHref} />;
}

type BoardProps = Pick<GameProps, "subject" | "exitHref"> & { question: OrderQuestion; round: ReturnType<typeof useRound> };

function OrderBoard({ question, round, subject, exitHref }: BoardProps) {
  const { steps } = question;
  const { order, setOrder, move, list, drag } = useOrderList(question.start);
  /** The step picked up by a click or a number; the next click, number or arrow says where it goes. */
  const [picked, setPicked] = useState<number | null>(null);
  /** The order that was checked; null after "Nie wiem". */
  const [answered, setAnswered] = useState<{ isCorrect: boolean; given: number[] | null } | null>(null);
  const [isHintShown, setHintShown] = useState(false);
  const [notice, setNotice] = useState("");
  const lang = subject.questionLang;
  const shouldFocus = useRef(false);
  useEffect(() => {
    if (shouldFocus.current) list.current?.querySelector<HTMLElement>("button[aria-pressed=true]")?.focus();
    shouldFocus.current = false;
  });

  /** The steps glide into the right order, each saying where the student had it. */
  function finish(given: number[] | null) {
    const isCorrect = given !== null && isOrderCorrect(steps, given);
    setPicked(null);
    setNotice("");
    setAnswered({ isCorrect, given });
    if (!isCorrect) setOrder(steps.map((_, index) => index));
    round.answer({ key: question.exerciseId, exerciseId: question.exerciseId, label: question.prompt, solution: numbered(steps), isCorrect, given: isCorrect ? undefined : asText(given), usedHint: isHintShown, promptLang: lang, answerLang: lang });
  }

  const asText = (given: number[] | null) => (given ? numbered(given.map((step) => steps[step])).slice(0, GIVEN_MAX) : SKIPPED_ANSWER);

  function shift(step: number, to: number) {
    if (to < 0 || to >= order.length) return;
    move(step, to);
    setNotice(`${steps[step]}: miejsce ${to + 1} z ${order.length}.`);
  }

  /** First pick takes a step, the second one puts it in the chosen place; the same step again lets it go. */
  function pick(position: number) {
    if (picked === null) {
      setPicked(order[position]);
      setNotice(`Wybrano: ${steps[order[position]]}, miejsce ${position + 1} z ${order.length}. Teraz wybierz miejsce.`);
      return;
    }
    if (order[position] !== picked) shift(picked, position);
    setPicked(null);
  }

  function showHint() {
    setHintShown(true);
    setPicked(null);
    move(0, 0);
  }

  function playByKey(key: string): boolean {
    if (answered) return false;
    const position = /^[1-9]$/.test(key) ? Number(key) - 1 : -1;
    if (position >= 0 && position < order.length) {
      shouldFocus.current = true;
      pick(position);
    } else if (key === "ArrowUp" || key === "ArrowDown") {
      const by = key === "ArrowUp" ? -1 : 1;
      if (picked === null) pick(by > 0 ? 0 : order.length - 1);
      else shift(picked, order.indexOf(picked) + by);
      shouldFocus.current = true;
    } else if (key === "Escape" && picked !== null) setPicked(null);
    else if (key.toLowerCase() === "s") finish(order);
    else return false;
    return true;
  }

  function verdictOf(step: number): OrderVerdict | null {
    if (!answered?.given) return null;
    const was = answered.given.indexOf(step);
    return { isInPlace: isInPlace(steps, answered.given, was), was };
  }

  return (
    <GameFrame exitHref={exitHref} segments={round.segments} results={round.results} position={round.index + 1} onKey={playByKey} keyHints={HINTS}>
      <Prompt label="Ułóż kolejność" hint={`${plural(order.length, STEP_FORMS)}, od pierwszego do ostatniego`}>
        <span lang={lang} className="block text-[clamp(1.5rem,5vw,2.25rem)] leading-[1.1]">{question.prompt}</span>
      </Prompt>
      {!answered || isHintShown ? <HintButton hint="pierwszy krok jest już na górze." isShown={isHintShown} onShow={showHint} /> : null}
      <ol ref={list} data-testid="order-steps" className="relative flex flex-col gap-2.5">
        {order.map((step, position) => (
          <OrderRow key={step} step={step} text={steps[step]} position={position} lang={lang} isPicked={picked === step} isDone={answered !== null} verdict={verdictOf(step)} onPick={() => pick(position)} drag={drag} />
        ))}
      </ol>
      <p aria-live="polite" className="sr-only">{notice}</p>
      {!answered ? (
        <AnswerActions canCheck onCheck={() => finish(order)} onSkip={() => finish(null)} className="mt-auto lg:mt-0" />
      ) : (
        <Feedback isCorrect={answered.isCorrect} text={[answered.isCorrect ? "" : "Na liście jest już właściwa kolejność.", question.explanation].filter(Boolean).join(" ")} onNext={round.next} />
      )}
    </GameFrame>
  );
}
