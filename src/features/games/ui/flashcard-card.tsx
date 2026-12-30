"use client";

import type { MouseEvent } from "react";
import * as m from "motion/react-m";
import { useMotionValue, useTransform, type PanInfo } from "motion/react";
import { SpeakButton } from "@/components/ui/speak-button";
import type { Subject } from "../subject";
import type { Card } from "../types";
import { Prompt } from "./game-frame-parts";

/** Past this distance or speed a released card counts as rated; anything less springs back. */
const SWIPE_DISTANCE = 100;
const SWIPE_SPEED = 600;

/** 1 = swiped right ("Umiem"), -1 = left ("Jeszcze nie umiem"). Exit flies the same way. */
export type SwipeDirection = 1 | -1;

export const cardExit = {
  exit: (direction: SwipeDirection) => ({ x: direction * 420, rotate: direction * 14, opacity: 0, transition: { duration: 0.28 } }),
};

type Props = { subject: Subject; card: Card; isFlipped: boolean; onFlip: () => void; onRate: (direction: SwipeDirection) => void };

/**
 * One card: tap or the button turns it over (3D), then a horizontal swipe rates it.
 * The back face is mounted only once flipped, so a screen reader never reads the answer early.
 */
export function FlashcardCard({ subject, card, isFlipped, onFlip, onRate }: Props) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-240, 240], [-10, 10]);
  const knowOpacity = useTransform(x, [20, SWIPE_DISTANCE], [0, 1]);
  const againOpacity = useTransform(x, [-SWIPE_DISTANCE, -20], [1, 0]);

  function release(_event: unknown, info: PanInfo) {
    const isFar = Math.abs(info.offset.x) > SWIPE_DISTANCE || Math.abs(info.velocity.x) > SWIPE_SPEED;
    if (isFar) onRate(info.offset.x > 0 ? 1 : -1);
  }

  function tapToFlip(event: MouseEvent) {
    // The speaker inside the card is its own button.
    if (isFlipped || (event.target as HTMLElement).closest("button")) return;
    onFlip();
  }

  return (
    <m.div
      variants={cardExit}
      initial={{ opacity: 0, scale: 0.94, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit="exit"
      drag={isFlipped ? "x" : false}
      dragSnapToOrigin
      dragElastic={0.7}
      onDragEnd={release}
      onClick={tapToFlip}
      style={{ x, rotate }}
      className={`relative [grid-area:1/1] perspective-[1200px] ${isFlipped ? "cursor-grab active:cursor-grabbing" : "cursor-pointer"}`}
    >
      <m.div
        animate={{ rotateY: isFlipped ? 180 : 0 }}
        transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
        className="grid min-h-[260px] transform-3d lg:min-h-[380px]"
      >
        {/* Invisible once turned away, so Tab cannot reach the speaker on the hidden side. */}
        <div aria-hidden={isFlipped} className={`flex flex-col justify-between gap-6 rounded-lg border-[1.5px] border-line bg-surface p-5 [grid-area:1/1] lg:p-8 backface-hidden ${isFlipped ? "invisible [transition:visibility_0s_100ms]" : ""}`}>
          <div className="flex items-start justify-between gap-3">
            <Prompt label={card.label} hint={card.note} lang={subject.frontLang} isStill>
              {card.front}
            </Prompt>
            {subject.speechLang ? <SpeakButton text={card.front} speechLang={subject.speechLang} where="flashcard" size={22} className="size-11" /> : null}
          </div>
          <div className="flex flex-col gap-2 text-ink-2 lg:text-lg">
            {card.example ? <div lang={subject.frontLang} className="italic text-ink">{card.example}</div> : null}
            <div>{subject.copy.recall}</div>
          </div>
        </div>
        {isFlipped ? (
          <div className="flex rotate-y-180 flex-col justify-between gap-6 rounded-lg border-[1.5px] border-line bg-surface p-5 [grid-area:1/1] lg:p-8 backface-hidden">
            <Prompt label={card.label} hint={card.note} lang={subject.frontLang} isStill>
              {card.front}
            </Prompt>
            <div className="flex flex-col gap-1 border-t border-line pt-4">
              <div lang={subject.backLang} className="text-xl font-semibold lg:text-2xl">{card.back}</div>
              {card.example ? <div lang={subject.frontLang} className="italic text-ink-2">{card.example}</div> : null}
            </div>
          </div>
        ) : null}
      </m.div>
      {/* Stamps sit on the edge that stays on screen: swiping right pushes the right edge out of view. */}
      <m.span style={{ opacity: knowOpacity }} aria-hidden className="pointer-events-none absolute left-4 top-4 -rotate-6 rounded-md border-2 border-ok bg-ok-soft px-2.5 py-1 font-display font-bold text-ok">
        Umiem
      </m.span>
      <m.span style={{ opacity: againOpacity }} aria-hidden className="pointer-events-none absolute right-4 top-4 rotate-6 rounded-md border-2 border-rev bg-rev-soft px-2.5 py-1 font-display font-bold text-rev">
        Jeszcze nie
      </m.span>
    </m.div>
  );
}
