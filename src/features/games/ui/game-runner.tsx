"use client";

import dynamic from "next/dynamic";
import type { RoundData } from "../rounds";
import { DictationGame } from "./dictation-game";
import { GapsGame } from "./gaps-game";
import { TrueFalseGame } from "./true-false-game";
import { MatchGame } from "./match-game";
import { MemoryGame } from "./memory-game";
import { OrderGame } from "./order-game";
import { QuizGame } from "./quiz-game";
import { SentenceGame } from "./sentence-game";
import type { GameProps } from "./shared";
import { SortGame } from "./sort-game";
import { SpellingGame } from "./spelling-game";
import { TransformationsGame } from "./transformations-game";
import { VerbsGame } from "./verbs-game";

// Split out so only the flashcards page downloads the motion runtime (drag + flip); still server-rendered.
const FlashcardsGame = dynamic(() => import("./flashcards-game").then((module) => module.FlashcardsGame));

/** `roundKey` changes with every server-built round, so "Jeszcze raz" remounts the game with fresh state. */
export function GameRunner({ round, roundKey, ...props }: GameProps & { round: RoundData; roundKey: string }) {
  switch (round.game) {
    case "fiszki":
      return <FlashcardsGame key={roundKey} cards={round.cards} {...props} />;
    case "quiz":
      return <QuizGame key={roundKey} questions={round.questions} {...props} />;
    case "dopasowywanie":
      return <MatchGame key={roundKey} round={round.round} cards={round.cards} {...props} />;
    case "memory":
      return <MemoryGame key={roundKey} deck={round.deck} cards={round.cards} {...props} />;
    case "luki":
      return <GapsGame key={roundKey} questions={round.questions} {...props} />;
    case "pisownia":
      return <SpellingGame key={roundKey} questions={round.questions} {...props} />;
    case "dyktando":
      return <DictationGame key={roundKey} questions={round.questions} {...props} />;
    case "czasowniki":
      return <VerbsGame key={roundKey} questions={round.questions} {...props} />;
    case "prawda-falsz":
      return <TrueFalseGame key={roundKey} questions={round.questions} {...props} />;
    case "ukladanka":
      return <SentenceGame key={roundKey} questions={round.questions} {...props} />;
    case "transformacje":
      return <TransformationsGame key={roundKey} questions={round.questions} {...props} />;
    case "sortowanie":
      return <SortGame key={roundKey} boards={round.boards} {...props} />;
    case "kolejnosc":
      return <OrderGame key={roundKey} questions={round.questions} {...props} />;
  }
}
