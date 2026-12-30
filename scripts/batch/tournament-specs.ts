/**
 * Answer-first item specs for the model tournament: the program fixes the answer and the rule,
 * the model only writes the context. Rules are written once by hand (Claude), never by the local model.
 */
export type Spec = {
  id: string;
  unitId: string;
  format: "wordform" | "transform";
  /** The single canonical answer the context must force. */
  answer: string;
  /** Other answers that are also right in any context the model writes (spelling variants, number). */
  alsoAccepted: string[];
  baseWord?: string;
  keyword?: string;
  /** Regex the source sentence must match, when the meaning hinges on one verb (both models wrote "believe" for SAID). */
  sourceMustMatch?: string;
  /** What the model must build, in plain English. */
  brief: string;
  rule: string;
};

export const SPECS: Spec[] = [
  { id: "wf-responsible", unitId: "S2", format: "wordform", baseWord: "RESPONSIBLE", answer: "responsibility", alsoAccepted: [],
    brief: "The gap needs the abstract noun from RESPONSIBLE.",
    rule: "Rzeczownik abstrakcyjny po przedimku lub czasowniku (take responsibility)\nSłowotwórstwo: responsible → responsibility (-ible → -ibility)\nPułapka: responsibleness nie istnieje." },
  { id: "wf-aware", unitId: "S2", format: "wordform", baseWord: "AWARE", answer: "awareness", alsoAccepted: [],
    brief: "The gap needs the abstract noun from AWARE.",
    rule: "Rzeczownik abstrakcyjny: aware → awareness (-ness)\nraise awareness of something = zwiększać świadomość czegoś\nPułapka: awarement nie istnieje." },
  { id: "wf-annoy", unitId: "S2", format: "wordform", baseWord: "ANNOY", answer: "annoyance", alsoAccepted: [],
    brief: "The gap needs the abstract noun from ANNOY.",
    rule: "Rzeczownik od czasownika: annoy → annoyance (-ance)\nto my annoyance = ku mojej irytacji\nPułapka: annoyment nie istnieje, a annoying to przymiotnik." },
  { id: "wf-compete", unitId: "S3", format: "wordform", baseWord: "COMPETE", answer: "competitive", alsoAccepted: [],
    brief: "The gap needs the adjective from COMPETE before a noun or after 'very/highly'.",
    rule: "Przymiotnik przed rzeczownikiem lub po highly/very: compete → competitive\nPułapka: competitional nie istnieje, competition to rzeczownik, competent znaczy kompetentny." },
  { id: "wf-success", unitId: "S3", format: "wordform", baseWord: "SUCCESS", answer: "unsuccessful", alsoAccepted: [],
    brief: "The gap needs the NEGATIVE adjective from SUCCESS; the context must clearly show failure.",
    rule: "Przymiotnik z przeczeniem: success → successful → unsuccessful (un- + -ful)\nKontekst pokazuje porażkę, więc potrzebny przeczący prefiks un-.\nPułapka: successful zmienia sens zdania na odwrotny." },
  { id: "tr-being", unitId: "G4", format: "transform", keyword: "BEING", answer: "was being repaired", alsoAccepted: ["were being repaired"],
    brief: "sourceSentence: active past continuous with the verb REPAIR. stem: the same meaning in the passive, starting with the object, gap for 'was/were being repaired'.",
    rule: "Strona bierna w past continuous: was/were + being + III forma\nCzynność w trakcie w przeszłości (were repairing), nowy podmiot i słowo BEING wymuszają stronę bierną w tym samym czasie.\nPułapka: was repaired to zwykły past simple, gubi „w trakcie”." },
  { id: "tr-been", unitId: "G4", format: "transform", keyword: "BEEN", answer: "has been cancelled", alsoAccepted: ["has been canceled", "have been cancelled", "have been canceled"],
    brief: "sourceSentence: active present perfect with the verb CANCEL. stem: passive starting with the object, gap for 'has/have been cancelled'.",
    rule: "Strona bierna w present perfect: has/have + been + III forma\nW zdaniu wyjściowym jest present perfect (have cancelled), więc w stronie biernej zostaje ten sam czas.\nPułapka: was cancelled zmienia czas na past simple." },
  { id: "tr-be", unitId: "G4", format: "transform", keyword: "BE", answer: "should be cleaned", alsoAccepted: [],
    brief: "sourceSentence: active sentence with SHOULD + CLEAN. stem: passive starting with the object, gap for 'should be cleaned'.",
    rule: "Strona bierna po modalu: modal + be + III forma\nshould clean → should be cleaned\nPułapka: should been cleaned albo should be clean (bez -ed)." },
  { id: "tr-had", unitId: "G4", format: "transform", keyword: "HAD", answer: "had my car repaired", alsoAccepted: ["had the car repaired"],
    brief: "sourceSentence: a natural past simple sentence where a professional (mechanic, hairdresser, technician…) did a service for the person speaking, with I/my. stem: starts with 'I' and continues with the gap for 'had my car repaired' then the rest.",
    rule: "have something done: had + obiekt + III forma = ktoś coś dla mnie zrobił (usługa)\nA mechanic repaired my car → I had my car repaired\nPułapka: I repaired my car znaczy, że zrobiłem to sam; szyk had repaired my car to inny czas (past perfect)." },
  { id: "tr-said", unitId: "G4", format: "transform", keyword: "SAID", sourceMustMatch: "\\bit is said that\\b", answer: "is said to have invented", alsoAccepted: [],
    brief: "sourceSentence: 'It is said that <person> invented <thing>' (past event, present belief). stem: starts with the person, gap for 'is said to have invented', then the thing.",
    rule: "Konstrukcja bierna z czasownikami opinii: podmiot + is said + to have + III forma\nMówi się teraz (is said) o czymś z przeszłości (invented), więc to have invented.\nPułapka: is said to invent dotyczy teraźniejszości lub zwyczaju." },
];
