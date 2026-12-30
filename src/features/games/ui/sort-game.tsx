"use client";

import { useEffect, useRef, useState } from "react";
import { buttonClass } from "@/components/ui/button";
import { boardAt, type SortBoard, type SortTile } from "../logic/sort";
import { UI_LANG } from "../subject";
import { SKIPPED_ANSWER } from "../types";
import { Feedback } from "./feedback";
import { GameFrame } from "./game-frame";
import { InLang, Prompt } from "./game-frame-parts";
import { RoundSummary } from "./round-summary";
import type { GameProps } from "./shared";
import { SortGroup } from "./sort-group";
import { SortTray } from "./sort-tray";
import { useRound } from "./use-round";

const COLUMNS: Record<number, string> = { 2: "lg:grid-cols-2", 3: "lg:grid-cols-3", 4: "lg:grid-cols-4", 5: "lg:grid-cols-5" };
const STEPS: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

/** The last answer: which tile, and the group it was put in (null after "Nie wiem"). */
type Last = { tile: SortTile; chosen: number | null };

/** Tiles go to their groups one by one; a tile put wrong moves to the right group and comes back another day. */
export function SortGame({ boards, subject, ctx, exitHref, summary }: GameProps & { boards: SortBoard[] }) {
  const round = useRound(boards.reduce((sum, board) => sum + board.tiles.length, 0), ctx);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const [last, setLast] = useState<Last | null>(null);
  const area = useRef<HTMLDivElement>(null);
  // The tile that had focus leaves the tray, so focus goes to the next one instead of falling back to <body>.
  const shouldFocus = useRef(false);
  useEffect(() => {
    if (shouldFocus.current) area.current?.querySelector<HTMLElement>("[data-tile][aria-pressed=true]")?.focus();
    shouldFocus.current = false;
  });
  if (round.isFinished) return <RoundSummary {...summary} subject={subject} results={round.results} />;

  const boardIndex = boardAt(boards, round.index);
  const board = boards[boardIndex];
  const lang = subject.questionLang;
  const verdicts = new Map(round.results.map((result) => [result.key, result.isCorrect]));
  const tray = board.tiles.filter((tile) => !verdicts.has(tile.id));
  const current = tray.find((tile) => tile.id === pickedId) ?? tray.at(0);
  const sorted = board.tiles.flatMap((tile) => (verdicts.has(tile.id) ? [{ ...tile, isCorrect: verdicts.get(tile.id) === true }] : []));
  const good = sorted.filter((tile) => tile.isCorrect).length;

  function put(tile: SortTile | undefined, chosen: number | null) {
    if (!tile) return;
    const isCorrect = chosen === tile.group;
    const following = tray[tray.indexOf(tile) + 1] ?? tray[0];
    shouldFocus.current = document.activeElement?.closest("[data-tile]") !== null;
    setLast({ tile, chosen });
    setPickedId(following.id);
    round.answer({
      key: tile.id,
      exerciseId: tile.id,
      label: tile.text,
      solution: board.groups[tile.group],
      isCorrect,
      given: isCorrect ? undefined : chosen === null ? SKIPPED_ANSWER : board.groups[chosen],
      promptLang: lang,
      answerLang: lang,
    });
    // The last tile waits for "Dalej", so the full board can be looked at.
    if (tray.length > 1) round.next();
  }

  function playByKey(key: string): boolean {
    if (!current) return false;
    const group = /^[1-9]$/.test(key) ? Number(key) - 1 : -1;
    if (group >= 0 && group < board.groups.length) put(current, group);
    else if (STEPS[key]) {
      setPickedId(tray[(tray.indexOf(current) + STEPS[key] + tray.length) % tray.length].id);
      shouldFocus.current = true;
    } else return false;
    return true;
  }

  function goNext() {
    setLast(null);
    setPickedId(null);
    round.next();
  }

  const hints = [{ keys: `1–${board.groups.length}`, label: "włóż do grupy" }, { keys: "← →", label: "inny kafelek" }];
  return (
    <GameFrame exitHref={exitHref} segments={round.segments} results={round.results} position={round.index + 1} onKey={playByKey} keyHints={hints}>
      <div key={boardIndex} className="animate-enter">
        <Prompt label="Sortowanie do grup" lang={lang} isStill>
          <span className="block text-[clamp(1.5rem,5vw,2.25rem)] leading-[1.1]">{board.question}</span>
        </Prompt>
        <p className="mt-2 text-ink-2">Przeciągnij kafelek do grupy albo wybierz go i kliknij grupę.</p>
      </div>
      <div ref={area} className="flex flex-col gap-4 lg:gap-5">
        {current ? <SortTray key={boardIndex} tiles={tray} currentId={current.id} lang={lang} onPick={setPickedId} onHover={setOver} onDrop={(id, group) => put(tray.find((tile) => tile.id === id), group)} /> : null}
        <div className={`grid grid-cols-2 gap-3 ${COLUMNS[board.groups.length]}`}>
          {board.groups.map((name, index) => (
            <SortGroup
              key={name}
              name={name}
              index={index}
              tiles={sorted.filter((tile) => tile.group === index)}
              lang={lang}
              isOver={over === index}
              isMissed={last !== null && last.chosen === index && last.tile.group !== index}
              isDisabled={!current}
              onChoose={() => put(current, index)}
            />
          ))}
        </div>
      </div>
      <p aria-live="polite" className="min-h-12 text-[1.0625rem] text-ink-2">
        {last ? (
          <span key={last.tile.id} className="block animate-enter">
            <strong className="text-ink">{last.chosen === last.tile.group ? "Dobrze:" : "Do powtórki:"}</strong> <InLang lang={lang}>{last.tile.text}</InLang> → <InLang lang={lang}>{board.groups[last.tile.group]}</InLang>
            {last.tile.explanation ? <InLang lang={UI_LANG}>. {last.tile.explanation}</InLang> : null}
          </span>
        ) : null}
      </p>
      {current ? (
        <button type="button" onClick={() => put(current, null)} className={buttonClass("secondary", "student", "self-start")}>
          Nie wiem
        </button>
      ) : (
        <Feedback isCorrect={good === sorted.length} text={`Od razu we właściwej grupie: ${good} z ${sorted.length}.`} onNext={goNext} />
      )}
    </GameFrame>
  );
}
