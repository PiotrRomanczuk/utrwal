import type { Subject } from "../subject";

/** Any topic taught in Polish: terms and definitions, questions with one right answer. No speech and no language games. */
export const GENERAL: Subject = {
  id: "general",
  frontLang: "pl",
  backLang: "pl",
  questionLang: "pl",
  speechLang: null,
  games: ["fiszki", "quiz", "dopasowywanie", "memory", "luki", "pisownia", "prawda-falsz", "sortowanie", "kolejnosc"],
  gameTexts: {
    dopasowywanie: { description: "Połącz pojęcie z definicją." },
    pisownia: { description: "Ułóż pojęcie z rozsypanych liter." },
    "prawda-falsz": { name: "Pytania testowe", description: "Prawda/fałsz albo A–D." },
  },
  copy: {
    askBack: "Co to znaczy?",
    askFront: "Które to pojęcie?",
    recall: "Przypomnij sobie definicję, potem odwróć kartę.",
    match: { heading: "Połącz pojęcie z definicją", help: "Najpierw wybierz pojęcie po lewej, potem jego definicję po prawej.", back: "definicję" },
    spelling: "Ułóż to pojęcie z liter",
    dictation: { heading: "Posłuchaj i wpisz", hint: "Podpowiedź" },
    returnsTomorrow: "To pojęcie wróci jutro.",
    allGood: "Wszystko dobrze. Te pojęcia wrócą za kilka dni.",
  },
};
