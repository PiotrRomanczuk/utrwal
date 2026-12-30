import { describe, expect, it } from "vitest";
import { errorsToFix } from "./errors-to-fix";
import { demoBrief, demoLesson } from "./fixtures";
import { parsePlanStages } from "./plan-minutes";
import { briefMistakes, checkPrepared, dateAndMaterialIssues, notesTenseIssues, isRealCorrection } from "./quality";
import type { PreparedLesson } from "./types";

describe("parsePlanStages", () => {
  it("reads range headings", () => {
    expect(parsePlanStages("## 0–5 · Rozgrzewka\ntext\n### 5-20: Zasada\n## 20–60 Ćwiczenia")).toEqual({
      stages: [{ label: "Rozgrzewka", minutes: 5 }, { label: "Zasada", minutes: 15 }, { label: "Ćwiczenia", minutes: 40 }],
      total: 60,
    });
  });

  it("reads a table with a minutes column", () => {
    const md = "| Etap | Min | Co robimy |\n| --- | --- | --- |\n| Rozgrzewka | 5 | pytania |\n| Zasada | 15 min | G8 |\n| Ćwiczenia | 40 | 1–8 |";
    expect(parsePlanStages(md).total).toBe(60);
    expect(parsePlanStages(md).stages[0]).toEqual({ label: "Rozgrzewka", minutes: 5 });
  });

  it("reads a table with time ranges and no minutes header", () => {
    const md = "| Czas od-do | Etap |\n|---|---|\n| 0–10 | Start |\n| 10–45 | Środek |";
    expect(parsePlanStages(md).total).toBe(45);
    const noHeader = "| Kiedy | Etap |\n|---|---|\n| 0-10 | Start |\n| 10-60 | Reszta |";
    expect(parsePlanStages(noHeader).total).toBe(60);
  });

  it("finds nothing in free text", () => {
    expect(parsePlanStages("Najpierw rozgrzewka, potem ćwiczenia.")).toEqual({ stages: [], total: 0 });
  });
});

describe("checkPrepared", () => {
  const brief = demoBrief();
  const fixed = errorsToFix(brief);

  it("passes the demo lesson", () => {
    expect(fixed).toHaveLength(2);
    expect(checkPrepared(demoLesson(), brief, fixed)).toEqual([]);
  });

  it("reports plan minutes, missing fixed exercises, too few exercises and invented corrections", () => {
    const lesson = demoLesson({
      planMd: "## 0–5 · Start\n## 5–50 · Reszta",
      exercises: demoLesson().exercises.slice(2, 8),
      corrections: ["Mówimy **in the morning**, nie ~~at the morning~~."],
    });
    const issues = checkPrepared(lesson, brief, fixed);
    expect(issues).toContain("planMd: etapy sumują się do 50 min, a lekcja trwa 60 min.");
    expect(issues).toContain("Za mało ćwiczeń: 6 (min 8).");
    expect(issues.filter((issue) => issue.startsWith("Brak stałego ćwiczenia"))).toHaveLength(2);
    expect(issues).toContain("Poprawka nie pochodzi z błędów ucznia w briefie (usuń ją): „Mówimy **in the morning**, nie ~~at the morning~~.”.");
    expect(issues).toContain("planMd: wspomnij dział książki maturalnej G8 („Inwersja i emfaza”).");
  });

  it("asks for word formation on the e8 track", () => {
    const e8 = demoBrief({ student: { ...brief.student, track: "e8" }, maturaUnit: null });
    const lesson = demoLesson({ exercises: demoLesson().exercises.filter((exercise) => !exercise.prompt.includes("SUCCEED")) });
    expect(checkPrepared(lesson, e8, fixed).some((issue) => issue.startsWith("Ścieżka e8"))).toBe(true);
  });

  it("rejects a plan without stages", () => {
    expect(checkPrepared(demoLesson({ planMd: "Plan: ćwiczymy." }), brief, fixed)[0]).toMatch(/^planMd: brak etapów/);
  });
});

describe("isRealCorrection", () => {
  const mistakes = [{ wrong: "I am living here since 2020.", right: "I have been living here since 2020." }];
  it("accepts a quote or a paraphrase sharing most words and rejects unrelated ones", () => {
    expect(isRealCorrection("Mówimy **I have been living here since 2020**.", mistakes)).toBe(true);
    expect(isRealCorrection("Z *since*: **have been living**, nie ~~am living~~ here.", mistakes)).toBe(true);
    expect(isRealCorrection("Mówimy **interested in**, nie ~~interested on~~.", mistakes)).toBe(false);
  });

  it("accepts short bold/struck fragments of long mistakes (smoke run 2026-10-21 false positives)", () => {
    const brief = demoBrief({
      digest: { covered: [], errors: [{ wrong: "The flight was delayed, so we must wait four hours.", right: "The flight was delayed, so we had to wait four hours." }], unfinished: [], homeworkSaid: [], nextPlanned: "" },
      appErrors: [{ source: "matura", prompt: "The hotel was ___ (COMFORT).", answer: "comfortful", expected: ["comfortable"] }],
    });
    const real = briefMistakes(brief);
    expect(isRealCorrection("Mówimy **had to**, nie ~~must~~.", real)).toBe(true);
    expect(isRealCorrection("Mówimy **comfortable**, nie ~~comfortful~~.", real)).toBe(true);
    expect(isRealCorrection("Mówimy **had to**, nie ~~have to~~.", real)).toBe(false);
    expect(isRealCorrection("Mówimy **wait**, nie ~~stay~~.", real)).toBe(false);
  });
});

describe("dates and material", () => {
  const base = { lessonDate: "2026-10-28", tasks: [{ text: "Zagraj rundę luk z lekcji 28.10", game: "luki" as const }], planMd: "## 0–5 · Rozgrzewka\n**Materiał:** tekst o podróżach" };
  it("accepts homework that names this lesson and a filled material", () => {
    expect(dateAndMaterialIssues(base as unknown as PreparedLesson)).toEqual([]);
  });
  it("flags another date and an empty material", () => {
    const lesson = { ...base, tasks: ["Powtórz słówka z lekcji 23.10"], planMd: "**Materiał:**\n## 5–20 · Reguła" };
    expect(dateAndMaterialIssues(lesson as unknown as PreparedLesson)).toHaveLength(2);
  });
});

describe("notes tense", () => {
  it("accepts a present-tense note", () => {
    expect(notesTenseIssues("## Na tej lekcji\nĆwiczymy trzeci tryb: *If I had known…*")).toEqual([]);
  });
  it("flags the past-tense heading and verbs of a note written as if after the lesson", () => {
    const issues = notesTenseIssues("## Co zrobiliśmy\nZaczęliśmy od błędów, potem ćwiczyliśmy *wish*.");
    expect(issues).toHaveLength(2);
    expect(issues[1]).toContain("Zaczęliśmy");
  });
});
