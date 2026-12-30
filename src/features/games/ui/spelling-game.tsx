"use client";

import { useState } from "react";
import { buttonClass } from "@/components/ui/button";
import { isNearMiss } from "@/lib/answers";
import { LETTERS, plural } from "@/lib/plural";
import { firstLetterTile } from "../logic/hints";
import { lettersOnly, type SpellingQuestion } from "../logic/spelling";
import { SKIPPED_ANSWER } from "../types";
import { AnswerActions } from "./answer-actions";
import { Feedback } from "./feedback";
import { GameFrame } from "./game-frame";
import { InLang, Prompt } from "./game-frame-parts";
import { HintButton } from "./hint-button";
import { PlacedTiles } from "./placed-tiles";
import { RoundSummary } from "./round-summary";
import { fieldVerdictClass, type GameProps } from "./shared";
import { useRound } from "./use-round";

const HINTS = [{ keys: "a–z", label: "wpisz litery" }, { keys: "⌫", label: "cofnij" }, { keys: "Enter", label: "sprawdź" }];

export function SpellingGame({ questions, subject, ctx, exitHref, summary }: GameProps & { questions: SpellingQuestion[] }) {
  const round = useRound(questions.length, ctx);
  // Indices of the tiles already placed, in the order they were tapped.
  const [placed, setPlaced] = useState<number[]>([]);
  const [verdict, setVerdict] = useState<boolean | null>(null);
  const [isSkipped, setSkipped] = useState(false);
  const [isHintShown, setHintShown] = useState(false);
  if (round.isFinished) return <RoundSummary {...summary} subject={subject} results={round.results} />;

  const question = questions[round.index];
  const assembled = placed.map((tile) => question.letters[tile]).join("");
  const isComplete = placed.length === question.letters.length;

  const solution = lettersOnly(question.answer);

  function record(isCorrect: boolean, given?: string) {
    setVerdict(isCorrect);
    round.answer({ key: question.itemId, itemId: question.itemId, label: question.answer, solution: question.hint, isCorrect, given, usedHint: isHintShown, promptLang: subject.frontLang, answerLang: subject.backLang, givenLang: subject.frontLang });
  }

  function check() {
    const isCorrect = assembled === solution;
    record(isCorrect, isCorrect ? undefined : assembled);
  }

  function skip() {
    setSkipped(true);
    record(false, SKIPPED_ANSWER);
  }

  /** The hint lays the first correct tile; whatever was placed before is taken back. */
  function showHint() {
    setHintShown(true);
    const tile = firstLetterTile(question.letters, question.answer);
    if (tile >= 0) setPlaced([tile]);
  }

  /** On a keyboard the word is simply typed: each letter takes its first free tile. */
  function typeLetter(key: string): boolean {
    if (verdict !== null) return false;
    const tile = question.letters.findIndex((letter, index) => letter === key.toLowerCase() && !placed.includes(index));
    if (tile >= 0) setPlaced([...placed, tile]);
    else if (key === "Backspace" && placed.length) setPlaced(placed.slice(0, -1));
    else if (key === "Enter" && isComplete) check();
    else return false;
    return true;
  }

  function goNext() {
    setPlaced([]);
    setVerdict(null);
    setSkipped(false);
    setHintShown(false);
    round.next();
  }

  return (
    <GameFrame exitHref={exitHref} segments={round.segments} results={round.results} position={round.index + 1} onKey={typeLetter} keyHints={HINTS}>
      <Prompt label={subject.copy.spelling} hint={plural(question.letters.length, LETTERS)} lang={subject.backLang}>
        {question.hint}
      </Prompt>
      {verdict === null || isHintShown ? <HintButton hint="pierwsza litera jest już na miejscu." isShown={isHintShown} onShow={showHint} /> : null}
      <div
        aria-live="polite"
        aria-label="Ułożone litery"
        className={`flex min-h-14 items-center rounded-md border-[1.5px] border-line-strong bg-surface px-3 font-mono text-2xl tracking-[0.12em] ${fieldVerdictClass(isSkipped ? null : verdict)}`}
      >
        {assembled ? <PlacedTiles parts={placed.map((tile) => question.letters[tile])} lang={subject.frontLang} /> : verdict === null ? <span className="font-sans text-base tracking-normal text-ink-2">Ułóż słowo z liter poniżej</span> : null}
      </div>
      <div className="flex flex-wrap gap-2">
        {question.letters.map((letter, tile) => (
          <button
            key={tile}
            lang={subject.frontLang}
            type="button"
            disabled={placed.includes(tile) || verdict !== null}
            onClick={() => setPlaced((current) => [...current, tile])}
            className={buttonClass("secondary", "student", "size-12 !px-0 font-mono text-xl")}
          >
            {letter}
          </button>
        ))}
      </div>
      {verdict === null ? (
        <AnswerActions canCheck={isComplete} onCheck={check} onSkip={skip} className="mt-auto lg:mt-0">
          <button type="button" disabled={!placed.length} onClick={() => setPlaced((current) => current.slice(0, -1))} className={buttonClass("text", "student")}>
            Cofnij literę
          </button>
        </AnswerActions>
      ) : (
        <Feedback
          isCorrect={verdict}
          isClose={!verdict && !isSkipped && isNearMiss(assembled, [question.answer])}
          text={
            <>
              <InLang lang={subject.frontLang}>{question.answer}</InLang> — <InLang lang={subject.backLang}>{question.hint}</InLang>
            </>
          }
          comparisons={isSkipped ? [] : [{ given: assembled, correct: solution, lang: subject.frontLang }]}
          onNext={goNext}
        />
      )}
    </GameFrame>
  );
}
