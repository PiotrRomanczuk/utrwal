/** One thing to learn, whatever the topic: a word and its translation, a term and its definition. */
export type Card = {
  id: string;
  /** Lesson or section the card belongs to; quiz distractors prefer the same one. */
  group: string | null;
  /** Cards of one kind look alike (words, idioms, roles…), so they make better distractors for each other. */
  kind: string;
  /** What the card is, shown above the front: "Słówko". */
  label: string;
  front: string;
  back: string;
  example: string | null;
  /** Small print under the front, e.g. pronunciation. */
  note: string | null;
  /** The front may be built from letter tiles (single, short terms only). */
  isSpellable: boolean;
};

/** A question with its accepted answers; `type` says how it is answered. */
export type Question = {
  id: string;
  type: "gap" | "fix" | "tfni" | "mc" | "sort" | "order";
  prompt: string;
  answers: string[];
  explanation: string;
  context: string | null;
  /**
   * "mc": four choices in paper order, answered by letter.
   * "sort": the groups; `prompt` is one tile, `context` the board's question and the answer is the tile's group.
   * "order" has none: `answers` are the steps, first to last.
   */
  options?: string[];
};

/** One answered question, shown in the round summary and sent to the server. */
export type RoundResult = {
  key: string;
  itemId?: string;
  exerciseId?: string;
  label: string;
  solution: string;
  isCorrect: boolean;
  given?: string;
  /** Matching: how many picks the pair took (1 = first try). */
  tries?: number;
  /** The hint was opened before answering; a correct answer then does not count as "I know it". */
  usedHint?: boolean;
  /** Language of `label` (the question side). */
  promptLang: string;
  /** Language of `solution` and `given` (the answer side). */
  answerLang: string;
  /** Language of `given` when the student answers in another language than `solution` (defaults to `answerLang`). */
  givenLang?: string;
  /** Timed games: how long the question took. */
  seconds?: number;
};

/** Recorded as the answer when the student taps "Nie wiem". */
export const SKIPPED_ANSWER = "—";
