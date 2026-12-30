"use client";

import { useEffect, useRef, useState } from "react";
import type { MemoryCard } from "../logic/pairs";
import type { Card, RoundResult } from "../types";
import { GameFrame } from "./game-frame";
import { MemoryTile, type TileState } from "./memory-tile";
import { RoundSummary } from "./round-summary";
import type { GameProps } from "./shared";
import { useArrowFocus } from "./use-arrow-focus";
import { useRound } from "./use-round";

type Props = GameProps & { deck: MemoryCard[]; cards: Card[] };

/** Long enough to read the second card before it turns over (FB-8). */
const FLIP_BACK_MS = 1800;
const HINTS = [{ keys: "← ↑ ↓ →", label: "wybierz kartę" }, { keys: "Spacja", label: "odkryj" }];

export function MemoryGame({ deck, cards, subject, ctx, exitHref, summary }: Props) {
  const pairCount = deck.length / 2;
  const round = useRound(pairCount, ctx);
  const isFinished = round.isFinished;
  const [open, setOpen] = useState<string[]>([]);
  const [matched, setMatched] = useState<ReadonlySet<string>>(new Set());
  // Count-up stopwatch: the round never ends on time (WCAG 2.2.1), only when every pair is found.
  const [elapsed, setElapsed] = useState(0);
  const [announcement, setAnnouncement] = useState("");
  const board = useRef<HTMLDivElement>(null);
  const moveFocus = useArrowFocus(board);
  const flipBack = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (isFinished) return;
    const timer = setInterval(() => setElapsed((current) => current + 1), 1000);
    return () => clearInterval(timer);
  }, [isFinished]);

  useEffect(() => () => {
    if (flipBack.current) clearTimeout(flipBack.current);
  }, []);

  const resultFor = (itemId: string, isCorrect: boolean): RoundResult => {
    const card = cards.find((entry) => entry.id === itemId);
    return { key: itemId, itemId, label: card?.front ?? "", solution: card?.back ?? "", isCorrect, promptLang: subject.frontLang, answerLang: subject.backLang };
  };

  if (round.isFinished) {
    return <RoundSummary {...summary} subject={subject} results={round.results} />;
  }

  function flip(card: MemoryCard) {
    if (open.includes(card.cardId) || matched.has(card.itemId)) return;
    // Two mismatched cards still showing: a tap on another card closes them at once and opens that card.
    const stillOpen = open.length === 2 ? [] : open;
    if (flipBack.current) clearTimeout(flipBack.current);
    flipBack.current = null;
    const nextOpen = [...stillOpen, card.cardId];
    setOpen(nextOpen);
    if (nextOpen.length < 2) return;
    const first = deck.find((entry) => entry.cardId === nextOpen[0]);
    if (first?.itemId === card.itemId) {
      setAnnouncement("Para!");
      setMatched((current) => new Set(current).add(card.itemId));
      setOpen([]);
      round.answer(resultFor(card.itemId, true));
      round.next();
    } else {
      setAnnouncement("Nie pasuje");
      flipBack.current = setTimeout(() => setOpen([]), FLIP_BACK_MS);
    }
  }

  function stateOf(card: MemoryCard): TileState {
    if (matched.has(card.itemId)) return "matched";
    if (!open.includes(card.cardId)) return "closed";
    return open.length === 2 ? "wrong" : "open";
  }

  return (
    <GameFrame exitHref={exitHref} segments={round.segments} results={round.results} position={Math.min(round.index + 1, pairCount)} onKey={moveFocus} keyHints={HINTS}>
      <div className="flex items-center gap-3">
        <span role="timer" className="font-mono text-sm" aria-label="Czas gry">
          {elapsed} s
        </span>
        <span className="sr-only" role="status" aria-live="polite">{announcement}</span>
      </div>
      <div ref={board} className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 lg:gap-3.5">
        {deck.map((card) => (
          <MemoryTile key={card.cardId} text={card.text} lang={card.side === "front" ? subject.frontLang : subject.backLang} state={stateOf(card)} onFlip={() => flip(card)} />
        ))}
      </div>
    </GameFrame>
  );
}
