import { ROUND_SIZE, type GameSlug } from "@/features/games/catalog";
import { buildDictationRound } from "@/features/games/logic/dictation";
import { pickFlashcards } from "@/features/games/logic/flashcards";
import { isTypedType } from "@/features/games/logic/gaps";
import { buildOrderRound } from "@/features/games/logic/order";
import { buildMatchRound, buildMemoryDeck } from "@/features/games/logic/pairs";
import { buildQuizRound } from "@/features/games/logic/quiz";
import { groupByText, isReadingType } from "@/features/games/logic/reading";
import { buildSentenceRound } from "@/features/games/logic/sentence";
import { buildSortRound } from "@/features/games/logic/sort";
import { buildTransformationRound } from "@/features/games/logic/transformations";
import { buildSpellingRound } from "@/features/games/logic/spelling";
import { buildVerbRound } from "@/features/games/logic/verbs";
import { PAIRS } from "@/features/games/rounds";
import { toCards, type EnglishItem } from "@/features/games/subjects/english";
import type { Question } from "@/features/games/types";
import { createRng } from "@/lib/shuffle";
import type { PreparedLesson } from "./types";

/** Games every prepared lesson must support, plus whatever its tasks assign. */
export const BASE_GAMES: readonly GameSlug[] = ["fiszki", "luki", "quiz", "dopasowywanie", "memory", "pisownia"];

export type PlayableRound = { game: GameSlug; size: number; issue: string | null };

function toEnglishItems(lesson: PreparedLesson): EnglishItem[] {
  return lesson.items.map((item, index) => ({ id: `item-${index}`, lessonId: "draft", ...item, example: item.example ?? null, ipa: item.ipa ?? null, past: item.past ?? null, pastParticiple: item.pastParticiple ?? null }));
}

function toQuestions(lesson: PreparedLesson): Question[] {
  return lesson.exercises.map((exercise, index) => ({ ...exercise, id: `exercise-${index}`, context: exercise.context ?? null }));
}

/** One round per game built with the games' own pure functions (DB-free: only the size of each round matters here). */
export function buildDraftRound(game: GameSlug, lesson: PreparedLesson, seed = 1): PlayableRound {
  const rng = createRng(seed);
  const all = toEnglishItems(lesson);
  const cards = toCards(all);
  const exercises = toQuestions(lesson);
  const round = (size: number, minimum: number, problem: string): PlayableRound => ({ game, size, issue: size >= minimum ? null : problem });
  switch (game) {
    case "fiszki":
      return round(pickFlashcards(cards, new Map(), new Date(), ROUND_SIZE, rng).length, 1, "Fiszki: brak słówek.");
    case "quiz":
      return round(buildQuizRound(cards, cards.length, rng).length, 1, `Quiz: potrzebne min. 4 słówka, jest ${cards.length}.`);
    case "dopasowywanie":
      return round(buildMatchRound(cards, PAIRS, rng).left.length, PAIRS, `Dopasowywanie: pełna plansza to ${PAIRS} par o różnych słowach i tłumaczeniach.`);
    case "memory":
      return round(buildMemoryDeck(cards, PAIRS, rng).length / 2, PAIRS, `Memory: pełna plansza to ${PAIRS} par o różnych słowach i tłumaczeniach.`);
    case "luki":
      return round(exercises.filter((exercise) => isTypedType(exercise.type)).length, 1, "Luki: brak luk i zdań do poprawy.");
    case "pisownia":
      return round(buildSpellingRound(cards, ROUND_SIZE, rng).length, 3, "Pisownia: potrzebne min. 3 pojedyncze słowa (kind word) do 10 liter.");
    case "dyktando":
      return round(buildDictationRound(cards, ROUND_SIZE, rng).length, 1, "Dyktando: brak słówek do podyktowania.");
    case "czasowniki":
      // The shared deck fills the round, so own verbs are optional; a verb without forms is still a problem.
      return round(buildVerbRound(all, ROUND_SIZE, rng).length, all.filter((item) => item.kind === "irregular_verb").length ? 1 : 0, "Czasowniki: czasownik bez II lub III formy.");
    case "prawda-falsz":
      return round(groupByText(exercises.filter((exercise) => isReadingType(exercise.type))).length, 1, "Czytanie: zadanie przypisuje grę, ale lekcja nie ma pytań do tekstu (tfni / mc).");
    case "transformacje":
      return round(buildTransformationRound(exercises, ROUND_SIZE, rng).length, 3, "Transformacje: potrzebne min. 3 luki w formacie „Zdanie. SŁOWO → zdanie z ___”.");
    case "sortowanie":
      return round(buildSortRound(exercises, ROUND_SIZE, rng).length, 1, "Sortowanie: zadanie przypisuje grę, ale lekcja nie ma kafelków z grupami (sort).");
    case "kolejnosc":
      return round(buildOrderRound(exercises, ROUND_SIZE, rng).length, 1, "Kolejność: zadanie przypisuje grę, ale lekcja nie ma list kroków (order).");
    case "ukladanka":
      return round(buildSentenceRound(exercises, ROUND_SIZE, rng).length, 3, "Układanka: potrzebne min. 3 zdania (luka albo zdanie do poprawy) o długości 4–12 słów.");
  }
}

/** Check D: every base game and every game assigned by a task gets a playable round. */
export function checkPlayable(lesson: PreparedLesson): { rounds: PlayableRound[]; issues: string[] } {
  const assigned = lesson.tasks.flatMap((task) => (typeof task === "string" || !task.game ? [] : [task.game]));
  const games = [...new Set([...BASE_GAMES, ...assigned])];
  const rounds = games.map((game) => buildDraftRound(game, lesson));
  return { rounds, issues: rounds.flatMap((round) => (round.issue ? [round.issue] : [])) };
}
