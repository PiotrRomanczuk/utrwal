"use client";

import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from "react";
import Link from "next/link";
import { Snail, Volume2 } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { useSpeechSupported } from "@/components/ui/speak-button";
import { useTrack } from "@/features/events/tracking";
import { isAnswerCorrect, isNearMiss } from "@/lib/answers";
import type { DictationQuestion } from "../logic/dictation";
import { SKIPPED_ANSWER } from "../types";
import { AnswerActions } from "./answer-actions";
import { Feedback } from "./feedback";
import { GameFrame } from "./game-frame";
import { InLang } from "./game-frame-parts";
import { HintButton } from "./hint-button";
import { ENTER_HINT } from "./key-hints";
import { RoundSummary } from "./round-summary";
import { SoundWave, useSpeaking } from "./sound-wave";
import { fieldClass, fieldVerdictClass, type GameProps } from "./shared";
import { useRound } from "./use-round";

/** A mouse click on "Posłuchaj" leaves the caret in the answer, so the student can listen again and keep typing. */
const keepCaret = (event: MouseEvent) => event.preventDefault();

export function DictationGame({ questions, subject, ctx, exitHref, summary }: GameProps & { questions: DictationQuestion[] }) {
  const isSupported = useSpeechSupported();
  const track = useTrack();
  const { isSpeaking, speakAloud } = useSpeaking(subject.speechLang);
  const round = useRound(questions.length, ctx);
  const [value, setValue] = useState("");
  const [isHintShown, setHintShown] = useState(false);
  const [verdict, setVerdict] = useState<boolean | null>(null);
  const [isPlayed, setPlayed] = useState(false);
  const [isSkipped, setSkipped] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  // The input stays mounted between words, so "Dalej" has to put the caret back by hand.
  useEffect(() => {
    field.current?.focus();
  }, [round.index]);
  if (round.isFinished) return <RoundSummary {...summary} subject={subject} results={round.results} />;

  const question = questions[round.index];

  function play(text: string, isSlow = false) {
    speakAloud(text, isSlow);
    setPlayed(true);
    track("audio_played", { where: "dictation" });
  }

  function record(isCorrect: boolean, given?: string) {
    setVerdict(isCorrect);
    round.answer({ key: question.itemId, itemId: question.itemId, label: question.answer, solution: question.hint, isCorrect, given, usedHint: isHintShown, promptLang: subject.frontLang, answerLang: subject.backLang, givenLang: subject.frontLang });
  }

  function check(event: FormEvent) {
    event.preventDefault();
    if (verdict !== null || !value.trim()) return;
    const isCorrect = isAnswerCorrect(value, [question.answer]);
    record(isCorrect, isCorrect ? undefined : value.trim());
  }

  function skip() {
    if (verdict !== null) return;
    setSkipped(true);
    record(false, SKIPPED_ANSWER);
  }

  function goNext() {
    setValue("");
    setHintShown(false);
    setVerdict(null);
    setSkipped(false);
    // Still inside the tap, so browsers that need a gesture for audio allow it.
    const following = questions[round.index + 1];
    setPlayed(false);
    if (following) play(following.answer);
    round.next();
  }

  return (
    <GameFrame exitHref={exitHref} segments={round.segments} results={round.results} position={round.index + 1} keyHints={ENTER_HINT}>
      <div>
        <div className="label-mono text-[0.8125rem]">{subject.copy.dictation.heading}</div>
        {isSupported ? (
          <div className="mt-4 flex flex-wrap gap-2.5">
            <button type="button" onMouseDown={keepCaret} onClick={() => play(question.answer)} className={buttonClass("primary", "student", `flex-[1_1_160px] text-[1.0625rem] ${isPlayed || verdict !== null ? "" : "motion-safe:animate-pulse"}`)}>
              {isSpeaking ? <SoundWave /> : <Volume2 size={20} aria-hidden />}
              Posłuchaj
            </button>
            <button type="button" onMouseDown={keepCaret} onClick={() => play(question.answer, true)} className={buttonClass("secondary", "student", "flex-[1_1_120px]")}>
              <Snail size={20} aria-hidden />
              Wolniej
            </button>
          </div>
        ) : (
          <p className="mt-3 text-[1.0625rem]">
            Ta przeglądarka nie odtwarza dźwięku. Spróbuj w Chrome albo Safari.{" "}
            <Link href={exitHref} className="font-semibold underline underline-offset-4">
              Wróć do ćwiczeń
            </Link>
          </p>
        )}
        <div className="mt-3">
          {verdict === null || isHintShown ? (
            <HintButton label={subject.copy.dictation.hint} hint={<InLang lang={subject.backLang}>{question.hint}</InLang>} isShown={isHintShown} onShow={() => setHintShown(true)} />
          ) : null}
        </div>
      </div>
      <form onSubmit={check} className="flex flex-col gap-3">
        <label className="flex flex-col gap-1 text-[0.8125rem] font-semibold">
          Co słyszysz?
          <input
            ref={field}
            id="dictation-answer"
            autoFocus
            className={`${fieldClass} ${fieldVerdictClass(isSkipped ? null : verdict)}`}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            readOnly={verdict !== null}
            lang={subject.frontLang}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
          />
        </label>
        {verdict === null ? <AnswerActions canCheck={Boolean(value.trim())} onSkip={skip} /> : null}
      </form>
      {verdict !== null ? (
        <Feedback
          isCorrect={verdict}
          isClose={!verdict && !isSkipped && isNearMiss(value, [question.answer])}
          text={
            <>
              <InLang lang={subject.frontLang}>{question.answer}</InLang> — <InLang lang={subject.backLang}>{question.hint}</InLang>
            </>
          }
          comparisons={isSkipped ? [] : [{ given: value.trim(), correct: question.answer, lang: subject.frontLang }]}
          onNext={goNext}
        />
      ) : null}
    </GameFrame>
  );
}
