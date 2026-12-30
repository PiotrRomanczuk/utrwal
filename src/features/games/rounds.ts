import type { ProgressState } from "@/lib/leitner";
import { shuffle, type Rng } from "@/lib/shuffle";
import type { GameSlug } from "./catalog";
import { buildDictationRound, type DictationQuestion } from "./logic/dictation";
import { pickFlashcards } from "./logic/flashcards";
import { pickGapRound } from "./logic/gaps";
import { buildOrderRound, type OrderQuestion } from "./logic/order";
import { buildMatchRound, buildMemoryDeck, type MatchRound, type MemoryCard } from "./logic/pairs";
import { buildQuizRound, type QuizQuestion } from "./logic/quiz";
import { READING_ROUND_MAX, takeWholeTexts } from "./logic/reading";
import { buildSentenceRound, type SentenceQuestion } from "./logic/sentence";
import { buildSortRound, type SortBoard } from "./logic/sort";
import { buildSpellingRound, type SpellingQuestion } from "./logic/spelling";
import type { TransformationQuestion } from "./logic/transformations";
import type { VerbQuestion } from "./logic/verbs";
import type { Card, Question } from "./types";

/** A full board of the pair games. */
export const PAIRS = 6;

export type RoundData =
  | { game: "fiszki"; cards: Card[] }
  | { game: "quiz"; questions: QuizQuestion[] }
  | { game: "dopasowywanie"; round: MatchRound; cards: Card[] }
  | { game: "memory"; deck: MemoryCard[]; cards: Card[] }
  | { game: "luki"; questions: Question[] }
  | { game: "pisownia"; questions: SpellingQuestion[] }
  | { game: "dyktando"; questions: DictationQuestion[] }
  | { game: "czasowniki"; questions: VerbQuestion[] }
  | { game: "prawda-falsz"; questions: Question[] }
  | { game: "ukladanka"; questions: SentenceQuestion[] }
  | { game: "transformacje"; questions: TransformationQuestion[] }
  | { game: "sortowanie"; boards: SortBoard[] }
  | { game: "kolejnosc"; questions: OrderQuestion[] };

export function roundLength(round: RoundData): number {
  switch (round.game) {
    case "fiszki":
      return round.cards.length;
    case "dopasowywanie":
      return round.round.left.length;
    case "memory":
      return round.deck.length / 2;
    case "sortowanie":
      return round.boards.reduce((sum, board) => sum + board.tiles.length, 0);
    default:
      return round.questions.length;
  }
}

export type CardGame = Extract<GameSlug, "fiszki" | "quiz" | "dopasowywanie" | "memory" | "pisownia" | "dyktando">;
export type QuestionGame = Extract<GameSlug, "luki" | "prawda-falsz" | "ukladanka" | "sortowanie" | "kolejnosc">;

type CardOptions = {
  size: number;
  /** Narrows which cards are asked; pair games always need a full board. */
  isPicked?: (id: string) => boolean;
  progress?: ReadonlyMap<string, ProgressState>;
  now?: Date;
  rng?: Rng;
};

/** A round from cards of any topic. Pure: whoever has the cards (database, JSON file) can call it. */
export function buildCardRound(game: CardGame, cards: readonly Card[], { size, isPicked = () => true, progress = new Map(), now = new Date(), rng = Math.random }: CardOptions): RoundData {
  const picked = cards.filter((card) => isPicked(card.id));
  switch (game) {
    case "fiszki":
      return { game, cards: pickFlashcards(picked, progress, now, size, rng) };
    case "quiz":
      // Questions come from the picked cards; wrong options still come from every card.
      return { game, questions: shuffle(buildQuizRound(cards, cards.length, rng).filter((question) => isPicked(question.itemId)), rng).slice(0, size) };
    case "dopasowywanie":
      return { game, round: buildMatchRound(cards, PAIRS, rng), cards: [...cards] };
    case "memory":
      return { game, deck: buildMemoryDeck(cards, PAIRS, rng), cards: [...cards] };
    case "pisownia":
      return { game, questions: buildSpellingRound(picked, size, rng) };
    case "dyktando":
      return { game, questions: buildDictationRound(picked, size, rng) };
  }
}

type QuestionOptions = { size: number; solvedIds?: ReadonlySet<string>; rng?: Rng };

/** A round from questions of any topic; the caller passes only the types the game can use. */
export function buildQuestionRound(game: QuestionGame, questions: readonly Question[], { size, solvedIds = new Set(), rng = Math.random }: QuestionOptions): RoundData {
  switch (game) {
    case "luki":
      return { game, questions: pickGapRound(questions, solvedIds, size, rng) };
    case "prawda-falsz":
      // Kept in paper order, one text after another: statements follow the text they are about.
      return { game, questions: takeWholeTexts([...questions], READING_ROUND_MAX) };
    case "ukladanka":
      return { game, questions: buildSentenceRound(questions, size, rng) };
    case "sortowanie":
      return { game, boards: buildSortRound(questions, size, rng) };
    case "kolejnosc":
      return { game, questions: buildOrderRound(questions, size, rng) };
  }
}
