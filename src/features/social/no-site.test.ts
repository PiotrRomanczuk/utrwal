import { describe, expect, it } from "vitest";
import { changedLines, NEUTRAL_CTA, type PlanPost, planEnd, planMoves, planNoSite, pointsAtSite, rewriteCta, rewriteSlides, SLIDE_CTA } from "./no-site";

const post = (id: string, local: string, caption: string, extra: Partial<PlanPost> = {}): PlanPost => ({
  id,
  local,
  caption,
  captionShort: null,
  slides: [{ kind: "cover", title: "x" }],
  production: null,
  ...extra,
});

describe("rewriteCta", () => {
  it("replaces the level-test CTA with the neutral one", () => {
    expect(rewriteCta("For = ile czasu.\n\nSprawdź swój poziom w 3 minuty: link w bio.")).toBe(`For = ile czasu.\n\n${NEUTRAL_CTA}`);
  });

  it("keeps the question of the quiz variant", () => {
    expect(rewriteCta("Tom on Friday.\n\nIle byś zdobył w pełnym teście? Link w bio. A, B czy C? 👇")).toBe("Tom on Friday.\n\nA, B czy C? 👇");
  });

  it("leaves other captions untouched", () => {
    const caption = "Zapisz, żeby nie zgubić, i wyślij komuś, kto tak mówi.";
    expect(rewriteCta(caption)).toBe(caption);
  });
});

describe("rewriteSlides", () => {
  it("replaces the link-in-bio headline of a cta slide and keeps the rest", () => {
    const slides = [{ kind: "cover", title: "x" }, { kind: "cta", text: "Sprawdź swój poziom w 3 minuty: link w bio", body: "Napisz w komentarzu." }];
    expect(rewriteSlides(slides)).toEqual([{ kind: "cover", title: "x" }, { kind: "cta", text: SLIDE_CTA, body: "Napisz w komentarzu." }]);
    expect(rewriteSlides([{ kind: "cta", text: "Zapisz przed sprawdzianem" }])).toEqual([{ kind: "cta", text: "Zapisz przed sprawdzianem" }]);
  });
});

describe("pointsAtSite", () => {
  it("finds a URL in the caption and the address on a cta slide", () => {
    expect(pointsAtSite(post("a", "2026-11-07T10:00", "Test: https://angielski.romanczuk.online/test-poziomu?utm_source=facebook"))).toBe(true);
    expect(pointsAtSite(post("b", "2026-11-07T10:00", "Bez linku", { slides: [{ kind: "cta", badge: "angielski.romanczuk.online/test-poziomu" }] }))).toBe(true);
    expect(pointsAtSite(post("c", "2026-11-07T10:00", "Sprawdź swój poziom w 3 minuty: link w bio."))).toBe(false);
  });
});

describe("planMoves", () => {
  const plan = [
    post("p1", "2026-11-02T09:00", "a"),
    post("s1", "2026-11-07T10:00", "https://angielski.romanczuk.online/a"),
    post("s2", "2026-11-11T19:00", "https://angielski.romanczuk.online/b"),
    post("s3", "2026-11-14T10:00", "https://angielski.romanczuk.online/c"),
    post("p2", "2026-11-29T19:00", "b"),
  ];

  it("moves site posts behind the last day, keeping order, spacing and time of day", () => {
    expect(planMoves(plan, "2026-11-29")).toEqual([
      { id: "s1", from: "2026-11-07T10:00", to: "2026-11-30T10:00" },
      { id: "s2", from: "2026-11-11T19:00", to: "2026-12-04T19:00" },
      { id: "s3", from: "2026-11-14T10:00", to: "2026-12-07T10:00" },
    ]);
  });

  it("ends the plan on the last day of the posts that stay", () => {
    expect(planEnd(plan)).toBe("2026-11-29");
  });

  it("does not move them again on a second run", () => {
    const moved = plan.map((item) => ({ ...item, local: planMoves(plan, "2026-11-29").find((move) => move.id === item.id)?.to ?? item.local }));
    expect(planMoves(moved, "2026-11-29")).toEqual([]);
  });
});

describe("planNoSite", () => {
  it("edits staying posts only and reports leftovers that still ask for a link", () => {
    const plan = planNoSite([
      post("p1", "2026-11-02T09:00", "Since.\n\nSprawdź swój poziom w 3 minuty: link w bio."),
      post("p2", "2026-11-03T09:00", "Kliknij link w opisie."),
      post("s1", "2026-11-07T10:00", "https://angielski.romanczuk.online/a\n\nSprawdź swój poziom w 3 minuty: link w bio."),
      post("p3", "2026-11-09T09:00", "Bez CTA."),
    ]);
    const after = `Since.\n\n${NEUTRAL_CTA}`;
    expect(plan.edits).toEqual([{ id: "p1", local: "2026-11-02T09:00", field: "caption", before: "Since.\n\nSprawdź swój poziom w 3 minuty: link w bio.", after, value: after }]);
    expect(plan.moves.map((move) => move.id)).toEqual(["s1"]);
    expect(plan.leftovers).toEqual(["p2"]);
  });

  it("lists changed lines for the diff", () => {
    expect(changedLines("a\nb", "a\nc")).toEqual({ removed: ["b"], added: ["c"] });
  });
});
