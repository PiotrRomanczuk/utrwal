import type { Card, Question } from "../types";

/** A topic that is not a language, used to prove the games do not assume English. */
const card = (id: string, front: string, back: string, kind = "termin"): Card => ({
  id, group: null, kind, label: "Pojęcie", front, back, example: null, note: null, isSpellable: true,
});

export const TERMS: Card[] = [
  card("t1", "Ryzyko", "Niepewne zdarzenie, które wpływa na cele"),
  card("t2", "Produkt", "Wynik pracy, który można opisać i sprawdzić"),
  card("t3", "Etap", "Część projektu między punktami decyzji"),
  card("t4", "Tolerancja", "Dopuszczalne odchylenie od planu"),
  card("t5", "Korzyść", "Mierzalna poprawa dla organizacji"),
  card("t6", "Zagadnienie", "Zdarzenie, które już wystąpiło i wymaga decyzji"),
  card("t7", "Uzasadnienie biznesowe", "Powód, dla którego projekt się opłaca"),
];

const question = (id: string, fields: Partial<Question>): Question => ({
  id, type: "mc", prompt: "", answers: [], explanation: "", context: null, ...fields,
});

export const EXAM: Question[] = [
  question("q1", { prompt: "Kto odpowiada za uzasadnienie biznesowe?", options: ["Sponsor", "Tester", "Dostawca"], answers: ["A"], explanation: "Sponsor pilnuje opłacalności." }),
  question("q2", { type: "tfni", prompt: "Ryzyko zawsze jest zagrożeniem.", answers: ["F"], explanation: "Bywa też szansą." }),
  question("q3", { type: "gap", prompt: "Projekt dzieli się na ___ zarządcze.", answers: ["etapy"] }),
];

const RESPONSE = { type: "sort", context: "Co to za reakcja na ryzyko?", options: ["Unikanie", "Zmniejszanie", "Przeniesienie"] } as const;
const response = (id: string, prompt: string, group: string, explanation = ""): Question =>
  question(id, { ...RESPONSE, options: [...RESPONSE.options], prompt, answers: [group], explanation });

export const SORTING: Question[] = [
  response("s1", "Rezygnacja z niepewnej technologii", "Unikanie", "Ryzyko znika razem z przyczyną."),
  response("s2", "Dodatkowe testy przed wdrożeniem", "Zmniejszanie"),
  response("s3", "Ubezpieczenie sprzętu", "Przeniesienie", "Koszt szkody ponosi ktoś inny."),
  response("s4", "Szkolenie zespołu", "Zmniejszanie"),
];

export const ORDERING: Question[] = [
  question("o1", { type: "order", prompt: "Praca z ryzykiem", answers: ["Rozpoznaj", "Oceń", "Zaplanuj reakcję", "Wdróż reakcję"], explanation: "Najpierw trzeba wiedzieć, co może się zdarzyć." }),
];
