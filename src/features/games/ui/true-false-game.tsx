"use client";

import { useState } from "react";
import { choiceLabel, isSameText, readingChoices } from "../logic/reading";
import { ReadingText } from "./reading-text";
import { UI_LANG } from "../subject";
import type { Question } from "../types";
import { Feedback } from "./feedback";
import { GameFrame } from "./game-frame";
import { InLang, QuestionEnter } from "./game-frame-parts";
import { RoundSummary } from "./round-summary";
import { AnswerOption, type GameProps, type OptionState } from "./shared";
import { optionIndex } from "./use-game-keys";
import { useRound } from "./use-round";

/** "Wybierz A, B, C albo D", for however many options the question has. */
const chooseLabel = (keys: string[]) => `Wybierz ${keys.slice(0, -1).join(", ")} albo ${keys.at(-1)}`;

/**
 * Exam-style reading task: the text stays on screen; each question is a statement (true / false / not in the text)
 * or an A–D question with the four options from the paper.
 */
export function TrueFalseGame({ questions, subject, ctx, exitHref, summary }: GameProps & { questions: Question[] }) {
  const round = useRound(questions.length, ctx);
  const [picked, setPicked] = useState<string | null>(null);
  if (round.isFinished) return <RoundSummary {...summary} subject={subject} results={round.results} />;

  const question = questions[round.index];
  const solution = question.answers[0];
  const choices = readingChoices(question);
  // True / false buttons are the app's own words; A–D options belong to the topic.
  const answerLang = question.type === "mc" ? subject.questionLang : UI_LANG;
  const labelOf = (value: string) => choiceLabel(question, value);

  function pick(value: string) {
    if (picked !== null) return;
    setPicked(value);
    const isCorrect = value === solution;
    round.answer({
      key: question.id,
      exerciseId: question.id,
      label: question.prompt,
      solution: labelOf(solution),
      isCorrect,
      given: isCorrect ? undefined : labelOf(value),
      promptLang: subject.questionLang,
      answerLang,
    });
  }

  function stateOf(value: string): OptionState {
    if (picked === null) return "default";
    if (value === solution) return "ok";
    return value === picked ? "bad" : "dim";
  }

  function pickByKey(key: string): boolean {
    const choice = choices[optionIndex(key, choices.map((entry) => entry.key))];
    if (picked !== null || !choice) return false;
    pick(choice.value);
    return true;
  }

  function goNext() {
    setPicked(null);
    round.next();
  }

  const text = question.context ? <ReadingText key={question.context} lang={subject.questionLang} text={question.context} isCompact={isSameText(questions, round.index)} /> : null;

  return (
    <GameFrame exitHref={exitHref} segments={round.segments} results={round.results} position={round.index + 1} aside={text} onKey={pickByKey} keyHints={[{ keys: choices.map((choice) => choice.key.charAt(0)).join(" "), label: "odpowiedź" }, { keys: "Enter", label: "dalej" }]}>
      <QuestionEnter>
        <div className="label-mono text-[0.8125rem]">{question.type === "mc" ? chooseLabel(choices.map((choice) => choice.key)) : "Prawda, fałsz czy brak informacji?"}</div>
        <p lang={subject.questionLang} className="mt-2 font-display text-[1.5rem] font-bold leading-[1.25] tracking-[-0.01em] text-balance">{question.prompt}</p>
      </QuestionEnter>
      <QuestionEnter className="flex flex-col gap-2.5 stagger-enter">
        {choices.map((choice) => (
          <div key={choice.value}>
            <AnswerOption
              text={choice.label}
              lang={answerLang}
              keyLabel={choice.key}
              state={stateOf(choice.value)}
              tag={choice.value === solution && picked !== solution ? "Poprawna" : undefined}
              isDisabled={picked !== null}
              onClick={() => pick(choice.value)}
            />
          </div>
        ))}
      </QuestionEnter>
      {picked !== null ? (
        <Feedback
          isCorrect={picked === solution}
          text={
            <>
              {picked === solution ? null : (
                <>
                  Poprawnie: <InLang lang={answerLang}>{labelOf(solution)}</InLang>
                  {question.explanation ? " · " : null}
                </>
              )}
              {question.explanation}
            </>
          }
          onNext={goNext}
        />
      ) : null}
    </GameFrame>
  );
}
