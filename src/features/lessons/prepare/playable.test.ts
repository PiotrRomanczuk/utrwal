import { describe, expect, it } from "vitest";
import { demoLesson } from "./fixtures";
import { buildDraftRound, checkPlayable } from "./playable";

describe("checkPlayable", () => {
  it("builds every base game for the demo lesson", () => {
    const { rounds, issues } = checkPlayable(demoLesson());
    expect(issues).toEqual([]);
    expect(rounds.map((round) => round.game)).toEqual(["fiszki", "luki", "quiz", "dopasowywanie", "memory", "pisownia"]);
    expect(rounds.find((round) => round.game === "memory")?.size).toBe(6);
  });

  it("flags short boards, missing spelling words and an assigned game without content", () => {
    const lesson = demoLesson({
      items: demoLesson().items.slice(0, 3).map((item) => ({ ...item, en: `${item.en} phrase` })),
      tasks: [{ text: "Zagraj w prawda/fałsz", game: "prawda-falsz" }],
    });
    const { issues } = checkPlayable(lesson);
    expect(issues).toEqual([
      "Quiz: potrzebne min. 4 słówka, jest 3.",
      "Dopasowywanie: pełna plansza to 6 par o różnych słowach i tłumaczeniach.",
      "Memory: pełna plansza to 6 par o różnych słowach i tłumaczeniach.",
      "Pisownia: potrzebne min. 3 pojedyncze słowa (kind word) do 10 liter.",
      "Czytanie: zadanie przypisuje grę, ale lekcja nie ma pytań do tekstu (tfni / mc).",
    ]);
  });

  it("treats duplicate translations as one pair, like the games do", () => {
    const items = demoLesson().items.map((item) => ({ ...item, pl: "podróż" }));
    expect(buildDraftRound("dopasowywanie", demoLesson({ items })).issue).not.toBeNull();
  });
});
