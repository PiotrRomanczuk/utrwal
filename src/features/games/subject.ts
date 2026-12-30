import { findGame, GAMES, type GameInfo, type GameSlug } from "./catalog";

/** The language of the app itself: buttons, feedback, explanations. */
export const UI_LANG = "pl";

/**
 * What the games need to know about a topic, so none of them has to assume English.
 * Plain data: it travels from the server page to the client games as a prop.
 */
export type Subject = {
  id: string;
  /** BCP 47 codes for `lang`: a card's front, its back, and questions with their answers. */
  frontLang: string;
  backLang: string;
  questionLang: string;
  /** Voice that reads the front of a card aloud; null hides the speaker. */
  speechLang: string | null;
  /** Games that make sense for the topic, in no particular order. */
  games: readonly GameSlug[];
  /** Replaces the catalogue name or description of a game. */
  gameTexts: Partial<Record<GameSlug, { name?: string; description?: string }>>;
  copy: SubjectCopy;
};

export type SubjectCopy = {
  /** Quiz headings: the front is shown and the back is picked, then the other way round. */
  askBack: string;
  askFront: string;
  /** Flashcards, before the card is turned. */
  recall: string;
  match: { heading: string; help: string; /** Accusative, after "wybierz": "znaczenie". */ back: string };
  spelling: string;
  dictation: { heading: string; hint: string };
  /** After a wrong quiz answer. */
  returnsTomorrow: string;
  /** Round summary without mistakes. */
  allGood: string;
};

/** One game as the topic calls it. */
export function gameFor(subject: Subject, slug: GameSlug): GameInfo {
  return { ...findGame(slug), ...subject.gameTexts[slug] };
}

/** The picker's games for a topic, in catalogue order. Dictation needs a voice, so it is left out without one. */
export function gamesFor(subject: Subject): GameInfo[] {
  const isPlayable = (slug: GameSlug) => subject.games.includes(slug) && (slug !== "dyktando" || subject.speechLang !== null);
  return GAMES.filter((game) => isPlayable(game.slug)).map((game) => gameFor(subject, game.slug));
}
