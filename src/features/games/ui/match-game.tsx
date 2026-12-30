"use client";

import { Fragment, useState } from "react";
import type { MatchRound } from "../logic/pairs";
import type { Card } from "../types";
import { GameFrame } from "./game-frame";
import { InLang } from "./game-frame-parts";
import { RoundSummary } from "./round-summary";
import { AnswerOption, type GameProps, type OptionState } from "./shared";
import { useRound } from "./use-round";

const LEFT_KEYS = ["1", "2", "3", "4", "5", "6"];
const RIGHT_KEYS = ["A", "B", "C", "D", "E", "F"];
const HINTS = [{ keys: "1–6", label: "lewa kolumna" }, { keys: "A–F", label: "prawa kolumna" }];

type Props = GameProps & { round: MatchRound; cards: Card[] };

export function MatchGame({ round: pairs, cards, subject, ctx, exitHref, summary }: Props) {
  const round = useRound(pairs.left.length, ctx);
  const [selected, setSelected] = useState<string | null>(null);
  const [matched, setMatched] = useState<ReadonlySet<string>>(new Set());
  /** Wrong picks per left item; every one is also saved as its own attempt (FB-9). */
  const [misses, setMisses] = useState<ReadonlyMap<string, number>>(new Map());
  const [wrong, setWrong] = useState<string | null>(null);
  const [lastPair, setLastPair] = useState<Card | null>(null);
  if (round.isFinished) return <RoundSummary {...summary} subject={subject} results={round.results} />;

  function pickLeft(itemId: string) {
    setSelected(itemId);
    setWrong(null);
  }

  function pickRight(itemId: string) {
    if (!selected) return;
    if (itemId !== selected) {
      setMisses((current) => new Map(current).set(selected, (current.get(selected) ?? 0) + 1));
      setWrong(itemId);
      round.logMiss({ itemId: selected, given: pairs.right.find((entry) => entry.itemId === itemId)?.text ?? "" });
      return;
    }
    const card = cards.find((entry) => entry.id === itemId);
    const tries = (misses.get(itemId) ?? 0) + 1;
    setMatched((current) => new Set(current).add(itemId));
    setSelected(null);
    setWrong(null);
    setLastPair(card ?? null);
    round.answer({ key: itemId, itemId, label: card?.front ?? "", solution: card?.back ?? "", isCorrect: tries === 1, tries, promptLang: subject.frontLang, answerLang: subject.backLang });
    round.next();
  }

  function pickByKey(key: string): boolean {
    const left = pairs.left[LEFT_KEYS.indexOf(key)];
    const right = pairs.right[RIGHT_KEYS.indexOf(key.toUpperCase())];
    if (left && !matched.has(left.itemId)) pickLeft(left.itemId);
    else if (right && selected && !matched.has(right.itemId)) pickRight(right.itemId);
    else return false;
    return true;
  }

  // The newest pair stays green until the next pick, then fades like the others: no timer to wait for.
  const matchedState = (itemId: string): OptionState => (lastPair?.id === itemId && !selected ? "ok" : "dim");
  const leftState = (itemId: string): OptionState => {
    if (matched.has(itemId)) return matchedState(itemId);
    return selected === itemId ? "selected" : "default";
  };
  const rightState = (itemId: string): OptionState => {
    if (matched.has(itemId)) return matchedState(itemId);
    return wrong === itemId ? "bad" : "default";
  };

  const selectedCard = cards.find((entry) => entry.id === selected);

  return (
    <GameFrame exitHref={exitHref} segments={round.segments} results={round.results} position={Math.min(round.index + 1, pairs.left.length)} onKey={pickByKey} keyHints={HINTS}>
      <div>
        <div className="label-mono text-[0.8125rem]">{subject.copy.match.heading}</div>
        <p className="mt-1 text-ink-2">{subject.copy.match.help}</p>
      </div>
      {/* Always in the DOM, so a screen reader hears the pick, the miss and the pair; the colours say it only to the eyes. */}
      <p aria-live="polite" className="sr-only">
        {wrong && selectedCard ? (
          <>
            Nie ta para. Wybrano: <InLang lang={subject.frontLang}>{selectedCard.front}</InLang>. Wybierz {subject.copy.match.back} jeszcze raz.
          </>
        ) : selectedCard ? (
          <>
            Wybrano: <InLang lang={subject.frontLang}>{selectedCard.front}</InLang>. Teraz wybierz {subject.copy.match.back}.
          </>
        ) : lastPair ? (
          <>
            Dobrze: <InLang lang={subject.frontLang}>{lastPair.front}</InLang> to <InLang lang={subject.backLang}>{lastPair.back}</InLang>.
          </>
        ) : null}
      </p>
      {/* One grid for both columns, so row i on the left is level with row i on the right. */}
      <div className="grid grid-cols-2 gap-2.5 lg:gap-x-8">
        {pairs.left.map((entry, row) => (
          <Fragment key={entry.itemId}>
            <AnswerOption
              text={entry.text}
              lang={subject.frontLang}
              state={leftState(entry.itemId)}
              tag="Para"
              isPressed={selected === entry.itemId}
              isDisabled={matched.has(entry.itemId)}
              isCompact
              shortcut={LEFT_KEYS[row]}
              onClick={() => pickLeft(entry.itemId)}
            />
            <AnswerOption
              text={pairs.right[row].text}
              lang={subject.backLang}
              state={rightState(pairs.right[row].itemId)}
              tag={wrong === pairs.right[row].itemId ? "Nie ta para" : "Para"}
              isDisabled={matched.has(pairs.right[row].itemId) || !selected}
              isCompact
              shortcut={RIGHT_KEYS[row]}
              onClick={() => pickRight(pairs.right[row].itemId)}
            />
          </Fragment>
        ))}
      </div>
    </GameFrame>
  );
}
