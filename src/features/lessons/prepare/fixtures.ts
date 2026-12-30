import type { PrepareBrief, PreparedLesson } from "./types";

/** Test fixtures: a fictional matura-r student and a lesson that passes check A. Not student data. */
export function demoBrief(overrides: Partial<PrepareBrief> = {}): PrepareBrief {
  return {
    student: { firstName: "Ewa", track: "matura-r", levels: { grammar: "B2", vocabulary: "B2" }, grade: "3 LO", hasDyslexia: true },
    lessonDate: "2026-10-23",
    programStep: { position: 5, title: "Inversion after negative adverbials", grammar: "Never have I…, Not only…, Hardly… when", theme: "Travel", output: "transformacje zdań", notes: "" },
    maturaUnit: { id: "G8", title: "Inwersja i emfaza" },
    nextPlanned: "Następnym razem: inwersja",
    digest: {
      covered: ["Passive voice"],
      errors: [{ wrong: "I am living here since 2020.", right: "I have been living here since 2020.", note: "Since → present perfect continuous." }],
      unfinished: [],
      homeworkSaid: ["Zadanie 3 ze strony 41"],
      nextPlanned: "inwersja",
    },
    appErrors: [{ source: "matura", prompt: "Never ___ such a beautiful view.", answer: "I have seen", expected: ["have I seen"], rule: "Po Never na początku: inwersja (have I seen)." }],
    knownItems: ["budget"],
    candidateWords: [{ en: "itinerary", level: "B2" }],
    profile: null,
    ...overrides,
  };
}

const gap = (prompt: string, answer: string) => ({ type: "gap" as const, prompt, answers: [answer], explanation: "Inwersja po przysłówku przeczącym.", context: null });

export function demoLesson(overrides: Partial<PreparedLesson> = {}): PreparedLesson {
  return {
    lessonDate: "2026-10-23",
    title: "Inwersja po przysłówkach przeczących",
    notesMd: "## Na tej lekcji\nĆwiczymy inwersję: *Never have I seen such a view.*",
    corrections: ["Mówimy **Never have I seen**, nie ~~Never I have seen~~."],
    teacherNotesMd: "Następnym razem: emfaza z It was … that.",
    items: ["accommodation:zakwaterowanie", "breathtaking:zapierający dech", "commute:dojeżdżać", "reluctant:niechętny", "scarcely:ledwo", "luggage:bagaż"].map((pair) => {
      const [en, pl] = pair.split(":");
      return { kind: "word" as const, en, pl, example: null, ipa: null, past: null, pastParticiple: null };
    }),
    exercises: [
      { type: "fix", prompt: "Never I have seen such a beautiful view.", answers: ["Never have I seen such a beautiful view."], explanation: "Po Never na początku: inwersja (have I seen).", context: null },
      { type: "fix", prompt: "I am living here since 2020.", answers: ["I have been living here since 2020."], explanation: "Since → present perfect continuous.", context: null },
      gap("I had never seen such chaos. NEVER → ___ such chaos.", "Never had I seen"),
      gap("The trip was a great ___ (SUCCEED).", "success"),
      gap("Hardly ___ (zdążyliśmy wejść) when the train left.", "had we got on"),
      gap("Not only ___ late, but he also forgot the tickets.", "was he"),
      gap("Rarely ___ such a calm flight.", "have I had"),
      gap("Little ___ that the hotel was closed.", "did we know"),
    ],
    tasks: [{ text: "Zagraj rundę luk z lekcji 23.10", game: "luki" }, "Napisz 5 zdań z inwersją."],
    planMd: "## 0–5 · Rozgrzewka\nPytania o podróże.\n## 5–25 · Inwersja\nZasada (dział G8).\n## 25–50 · Ćwiczenia\nTransformacje.\n## 50–60 · Podsumowanie\nPraca domowa.",
    rationaleMd: "Krok 5 programu; błędy z aplikacji (Never I have seen).",
    ...overrides,
  };
}
