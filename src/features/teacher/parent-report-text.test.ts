import { describe, expect, it } from "vitest";
import { composeParentReport, type WeeklyReportData } from "./parent-report-text";

const base: WeeklyReportData = {
  firstName: "Gosia",
  fromIso: "2026-10-03",
  toIso: "2026-10-09",
  lessons: [{ lessonDate: "2026-10-09", title: "Arkusz rejonowy" }],
  practice: { days: 3, answers: 40, correct: 30, minutes: 25, reviews: 2, lessonsOpened: 1 },
  streak: 3,
  homework: {
    lessonDate: "2026-10-09",
    tasks: [
      { text: "Dokończ zadanie 2", isDone: true },
      { text: "Zrób rundę fiszek", isDone: false },
    ],
  },
  weakWords: [{ en: "restaurateur", pl: "właściciel restauracji" }],
};

describe("composeParentReport", () => {
  it("summarises lessons, practice, homework and words to revise", () => {
    const { subject, body } = composeParentReport(base);
    expect(subject).toBe("Gosia: angielski, podsumowanie tygodnia 03.10–09.10");
    expect(body).toContain("- 09.10: Arkusz rejonowy");
    expect(body).toContain("3 dni, ok. 25 min, 40 odpowiedzi, 75% poprawnych. Seria: 3 dni z rzędu. Ukończone powtórki dnia: 2. Przeczytane notatki z lekcji: 1.");
    expect(body).toContain("zrobione 1 z 2.\n- [x] Dokończ zadanie 2\n- [ ] Zrób rundę fiszek");
    expect(body).toContain("restaurateur (właściciel restauracji)");
  });

  it("stays honest about a quiet week", () => {
    const { body } = composeParentReport({ ...base, lessons: [], practice: { days: 0, answers: 0, correct: 0, minutes: 0, reviews: 0, lessonsOpened: 0 }, homework: null, weakWords: [] });
    expect(body).toContain("w tym tygodniu nie było lekcji");
    expect(body).toContain("nie było jeszcze ćwiczeń na stronie");
    expect(body).not.toContain("Praca domowa");
    expect(body).not.toContain("Warto jeszcze powtórzyć");
  });
});
