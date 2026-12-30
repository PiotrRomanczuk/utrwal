import { GAME_SLUGS } from "../catalog";
import type { Subject } from "../subject";
import type { Card } from "../types";

/** A vocabulary row as the database stores it. Only this adapter and the irregular verbs game read these fields. */
export type EnglishItem = {
  id: string;
  kind: "word" | "idiom" | "irregular_verb";
  lessonId?: string | null;
  en: string;
  pl: string;
  example: string | null;
  ipa: string | null;
  past: string | null;
  pastParticiple: string | null;
};

export const ENGLISH: Subject = {
  id: "english",
  frontLang: "en",
  backLang: "pl",
  questionLang: "en",
  speechLang: "en-GB",
  games: GAME_SLUGS,
  gameTexts: {},
  copy: {
    askBack: "Co znaczy po polsku?",
    askFront: "Jak to będzie po angielsku?",
    recall: "Przypomnij sobie znaczenie, potem odwróć kartę.",
    match: { heading: "Połącz słowo z tłumaczeniem", help: "Najpierw wybierz słowo po lewej, potem jego znaczenie po prawej.", back: "znaczenie" },
    spelling: "Ułóż to słowo po angielsku",
    dictation: { heading: "Posłuchaj i wpisz po angielsku", hint: "Podpowiedź po polsku" },
    returnsTomorrow: "To słówko wróci jutro.",
    allGood: "Wszystko dobrze. Te słówka wrócą za kilka dni.",
  },
};

/** Vocabulary as cards: English in front, Polish on the back. Irregular verbs have their own game and are left out. */
export function toCards(items: readonly EnglishItem[]): Card[] {
  return items
    .filter((item) => item.kind !== "irregular_verb")
    .map((item) => ({
      id: item.id,
      group: item.lessonId ?? null,
      kind: item.kind,
      label: item.kind === "idiom" ? "Wyrażenie" : "Słówko",
      front: item.en,
      back: item.pl,
      example: item.example,
      note: item.ipa,
      isSpellable: item.kind === "word",
    }));
}
