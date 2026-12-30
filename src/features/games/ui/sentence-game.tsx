"use client";

import { useEffect, useRef, useState } from "react";
import { buttonClass } from "@/components/ui/button";
import { plural } from "@/lib/plural";
import { firstWordTile, isSentenceCorrect, nextFreeTile, type SentenceQuestion } from "../logic/sentence";
import { UI_LANG } from "../subject";
import { SKIPPED_ANSWER } from "../types";
import { AnswerActions } from "./answer-actions";
import { Feedback } from "./feedback";
import { GameFrame } from "./game-frame";
import { InLang, Prompt } from "./game-frame-parts";
import { HintButton } from "./hint-button";
import { PlacedTiles } from "./placed-tiles";
import { RoundSummary } from "./round-summary";
import { fieldVerdictClass, type GameProps } from "./shared";
import { useArrowFocus } from "./use-arrow-focus";
import { useRound } from "./use-round";

const HINTS = [{ keys: "← →", label: "wybierz słowo" }, { keys: "Enter", label: "wstaw" }, { keys: "⌫", label: "cofnij" }];
const TILES = ["słowo", "słowa", "słów"] as const;

export function SentenceGame({ questions, subject, ctx, exitHref, summary }: GameProps & { questions: SentenceQuestion[] }) {
  const round = useRound(questions.length, ctx);
  // Indices of the tiles already placed, in the order they were tapped.
  const [placed, setPlaced] = useState<number[]>([]);
  const [verdict, setVerdict] = useState<boolean | null>(null);
  const [isSkipped, setSkipped] = useState(false);
  const [isHintShown, setHintShown] = useState(false);
  const tileRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const board = useRef<HTMLDivElement>(null);
  const moveFocus = useArrowFocus(board);
  const checkRef = useRef<HTMLButtonElement>(null);
  // A tile that was just used is disabled, and a disabled button cannot keep focus (it falls back to <body>), so focus moves on after the render.
  const pendingFocus = useRef<number | "check" | null>(null);
  useEffect(() => {
    const target = pendingFocus.current;
    pendingFocus.current = null;
    if (target === "check") checkRef.current?.focus();
    else if (target !== null) tileRefs.current[target]?.focus();
  });
  if (round.isFinished) return <RoundSummary {...summary} subject={subject} results={round.results} />;

  const question = questions[round.index];
  const assembled = placed.map((tile) => question.words[tile]);
  const isCompared = verdict === false && !isSkipped;
  const isComplete = placed.length === question.words.length;

  function record(isCorrect: boolean, given?: string) {
    setVerdict(isCorrect);
    round.answer({ key: question.exerciseId, exerciseId: question.exerciseId, label: question.answer, solution: question.explanation, isCorrect, given, usedHint: isHintShown, promptLang: subject.questionLang, answerLang: UI_LANG, givenLang: subject.questionLang });
  }

  function check() {
    const isCorrect = isSentenceCorrect(assembled, question.answer, question.alternatives);
    record(isCorrect, isCorrect ? undefined : assembled.join(" "));
  }

  function skip() {
    setSkipped(true);
    record(false, SKIPPED_ANSWER);
  }

  /** Focus goes to the next free tile, or to "Sprawdź" when the sentence is complete. */
  function place(tile: number) {
    const next = [...placed, tile];
    const free = nextFreeTile(question.words.length, next, tile);
    pendingFocus.current = free >= 0 ? free : "check";
    setPlaced(next);
  }

  function undo() {
    const removed = placed.at(-1);
    if (removed === undefined) return;
    pendingFocus.current = removed;
    setPlaced(placed.slice(0, -1));
  }

  /** The hint lays the first word; whatever was placed before is taken back. */
  function showHint() {
    setHintShown(true);
    const tile = firstWordTile(question.words, question.answer);
    if (tile < 0) return;
    pendingFocus.current = nextFreeTile(question.words.length, [tile], tile);
    setPlaced([tile]);
  }

  function playByKey(key: string): boolean {
    if (verdict !== null) return false;
    if (key !== "Backspace") return moveFocus(key);
    undo();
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
    <GameFrame exitHref={exitHref} segments={round.segments} results={round.results} position={round.index + 1} onKey={playByKey} keyHints={HINTS}>
      <Prompt label="Układanka" hint={plural(question.words.length, TILES)}>
        Ułóż zdanie z tych słów
      </Prompt>
      {verdict === null || isHintShown ? <HintButton hint="pierwsze słowo jest już na miejscu." isShown={isHintShown} onShow={showHint} /> : null}
      <div aria-live="polite" className={`flex min-h-20 items-center rounded-md border-[1.5px] border-line-strong bg-surface px-3 py-2 text-xl leading-[1.4] ${fieldVerdictClass(isSkipped ? null : verdict)}`}>
        <span className="sr-only">Ułożone zdanie:</span>
        {assembled.length ? <PlacedTiles parts={assembled} lang={subject.questionLang} separator=" " /> : verdict === null ? <span className="text-base text-ink-2">Wybieraj słowa po kolei</span> : null}
      </div>
      <div ref={board} lang={subject.questionLang} data-testid="sentence-tiles" className="flex flex-wrap gap-2.5">
        {question.words.map((word, tile) => (
          <button
            key={tile}
            ref={(element) => {
              tileRefs.current[tile] = element;
            }}
            type="button"
            disabled={placed.includes(tile) || verdict !== null}
            onClick={() => place(tile)}
            className={buttonClass("secondary", "student", "min-h-12 min-w-12 !px-3 text-lg")}
          >
            {word}
          </button>
        ))}
      </div>
      {verdict === null ? (
        <AnswerActions canCheck={isComplete} onCheck={check} onSkip={skip} checkRef={checkRef} className="mt-auto lg:mt-0">
          <button type="button" disabled={!placed.length} onClick={undo} className={buttonClass("text", "student")}>
            Cofnij słowo
          </button>
        </AnswerActions>
      ) : (
        <Feedback
          isCorrect={verdict}
          isClose={false}
          text={
            // The comparison above already spells out the right sentence.
            isCompared ? question.explanation : <><InLang lang={subject.questionLang}>{question.answer}</InLang>{question.explanation ? ` — ${question.explanation}` : null}</>
          }
          comparisons={!isCompared ? [] : [{ given: assembled.join(" "), correct: question.answer, lang: subject.questionLang }]}
          onNext={goNext}
        />
      )}
    </GameFrame>
  );
}
