"use client";

import { useState } from "react";
import type { QuizQuestion } from "../logic/quiz";
import { Feedback } from "./feedback";
import { GameFrame } from "./game-frame";
import { InLang, Prompt, QuestionEnter } from "./game-frame-parts";
import { RoundSummary } from "./round-summary";
import { AnswerOption, type GameProps, type OptionState } from "./shared";
import { optionIndex } from "./use-game-keys";
import { useRound } from "./use-round";

const KEYS = ["A", "B", "C", "D"];
const HINTS = [{ keys: "A–D", label: "odpowiedź" }, { keys: "Enter", label: "dalej" }];

function optionState(option: string, picked: string | null, correct: string): OptionState {
  if (!picked) return "default";
  if (option === correct) return "ok";
  return option === picked ? "bad" : "dim";
}

export function QuizGame({ questions, subject, ctx, exitHref, summary }: GameProps & { questions: QuizQuestion[] }) {
  const round = useRound(questions.length, ctx);
  const [picked, setPicked] = useState<string | null>(null);
  if (round.isFinished) return <RoundSummary {...summary} subject={subject} results={round.results} />;

  const question = questions[round.index];
  const isCorrect = picked === question.correct;
  const isFrontAsked = question.direction === "front-back";
  const front = isFrontAsked ? question.prompt : question.correct;
  const back = isFrontAsked ? question.correct : question.prompt;
  const promptLang = isFrontAsked ? subject.frontLang : subject.backLang;
  const answerLang = isFrontAsked ? subject.backLang : subject.frontLang;

  function pick(option: string) {
    setPicked(option);
    round.answer({
      key: question.itemId,
      itemId: question.itemId,
      label: front,
      solution: back,
      isCorrect: option === question.correct,
      given: option === question.correct ? undefined : option,
      promptLang: subject.frontLang, answerLang: subject.backLang, givenLang: answerLang,
    });
  }

  function pickByKey(key: string): boolean {
    const option = question.options[optionIndex(key, KEYS)];
    if (picked !== null || option === undefined) return false;
    pick(option);
    return true;
  }

  function goNext() {
    setPicked(null);
    round.next();
  }

  return (
    <GameFrame exitHref={exitHref} segments={round.segments} results={round.results} position={round.index + 1} onKey={pickByKey} keyHints={HINTS} details={picked ? <Glossary entries={question.glossary} optionLang={answerLang} meaningLang={promptLang} /> : null}>
      <Prompt label={isFrontAsked ? subject.copy.askBack : subject.copy.askFront} hint={question.note} lang={promptLang}>
        {question.prompt}
      </Prompt>
      {/* The wrapper div enters, the option inside pops or shakes: one element cannot run both. */}
      <QuestionEnter className="flex flex-col gap-2.5 stagger-enter">
        {question.options.map((option, position) => (
          <div key={option}>
            <AnswerOption
              keyLabel={KEYS[position]}
              text={option}
              lang={answerLang}
              state={optionState(option, picked, question.correct)}
              tag={option === question.correct && !isCorrect ? "Poprawna" : undefined}
              isDisabled={picked !== null}
              onClick={() => pick(option)}
            />
          </div>
        ))}
      </QuestionEnter>
      {picked ? (
        <Feedback
          isCorrect={isCorrect}
          text={
            isCorrect ? (
              <>
                <InLang lang={subject.frontLang}>{front}</InLang> — <InLang lang={subject.backLang}>{back}</InLang>
              </>
            ) : (
              <>
                <InLang lang={subject.frontLang}>{front}</InLang> to „<InLang lang={subject.backLang}>{back}</InLang>”. {subject.copy.returnsTomorrow}
              </>
            )
          }
          onNext={goNext}
        />
      ) : null}
    </GameFrame>
  );
}

/** After the answer: what the wrong options mean, so a distractor is learnt too (FB-6). */
type GlossaryProps = { entries: QuizQuestion["glossary"]; optionLang: string; meaningLang: string };

function Glossary({ entries, optionLang, meaningLang }: GlossaryProps) {
  const explained = entries.filter((entry) => entry.meaning);
  if (!explained.length) return null;
  return (
    <section aria-label="Pozostałe odpowiedzi" className="animate-enter rounded-md border border-line bg-sunken px-3.5 py-2.5">
      <div className="label-mono text-xs">Pozostałe odpowiedzi</div>
      <ul className="mt-1.5 flex flex-col gap-1 text-[0.9375rem]">
        {explained.map((entry) => (
          <li key={entry.option}>
            <span lang={optionLang} className="font-semibold">
              {entry.option}
            </span>
            <span className="text-ink-2">
              {" — "}
              <span lang={meaningLang}>{entry.meaning}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
