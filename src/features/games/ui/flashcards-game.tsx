"use client";

import { useState } from "react";
import { AnimatePresence, LazyMotion, MotionConfig } from "motion/react";
import { buttonClass } from "@/components/ui/button";
import type { Card } from "../types";
import { FlashcardCard, type SwipeDirection } from "./flashcard-card";
import { GameFrame } from "./game-frame";
import { RoundSummary } from "./round-summary";
import type { GameProps } from "./shared";
import { useRound } from "./use-round";

const loadFeatures = () => import("./flashcard-motion.features").then((module) => module.default);

const FLIP_HINTS = [{ keys: "Spacja", label: "odwróć" }];
const RATE_HINTS = [{ keys: "←", label: "jeszcze nie umiem" }, { keys: "→", label: "umiem" }];

export function FlashcardsGame({ cards, subject, ctx, exitHref, summary }: GameProps & { cards: Card[] }) {
  const round = useRound(cards.length, ctx);
  const [isFlipped, setFlipped] = useState(false);
  const [direction, setDirection] = useState<SwipeDirection>(1);
  if (round.isFinished) return <RoundSummary {...summary} subject={subject} results={round.results} />;

  const card = cards[round.index];

  function rate(swipe: SwipeDirection) {
    round.answer({ key: card.id, itemId: card.id, label: card.front, solution: card.back, isCorrect: swipe === 1, promptLang: subject.frontLang, answerLang: subject.backLang });
    setDirection(swipe);
    setFlipped(false);
    round.next();
  }

  function playByKey(key: string): boolean {
    if (!isFlipped && (key === " " || key === "Enter")) setFlipped(true);
    else if (isFlipped && (key === "ArrowRight" || key === "ArrowLeft")) rate(key === "ArrowRight" ? 1 : -1);
    else return false;
    return true;
  }

  return (
    <GameFrame exitHref={exitHref} segments={round.segments} results={round.results} position={round.index + 1} onKey={playByKey} keyHints={isFlipped ? RATE_HINTS : FLIP_HINTS}>
      <MotionConfig reducedMotion="user">
        <LazyMotion features={loadFeatures} strict>
          {/* One grid cell: the rated card flies out over the next one instead of pushing it down. */}
          <div className="grid touch-pan-y">
            <AnimatePresence initial={false} custom={direction}>
              <FlashcardCard key={card.id} subject={subject} card={card} isFlipped={isFlipped} onFlip={() => setFlipped(true)} onRate={rate} />
            </AnimatePresence>
          </div>
        </LazyMotion>
      </MotionConfig>
      {isFlipped ? (
        <div className="mt-auto flex flex-col gap-2 lg:mt-0">
          <div className="flex flex-wrap gap-2.5">
            <button type="button" onClick={() => rate(-1)} className={buttonClass("secondary", "student", "flex-[1_1_160px] text-[1.0625rem]")}>
              Jeszcze nie umiem
            </button>
            <button type="button" autoFocus onClick={() => rate(1)} className={buttonClass("primary", "student", "flex-[1_1_160px] text-[1.0625rem]")}>
              Umiem
            </button>
          </div>
          <p className="text-center text-[0.8125rem] text-ink-2 [@media(pointer:fine)]:hidden">albo przesuń kartę: w prawo umiem, w lewo jeszcze nie</p>
        </div>
      ) : (
        <button type="button" autoFocus onClick={() => setFlipped(true)} className={buttonClass("primary", "student", "mt-auto text-[1.0625rem] lg:mt-0")}>
          Odwróć kartę
        </button>
      )}
    </GameFrame>
  );
}
