import { describe, expect, it } from "vitest";
import type { PostInput } from "../post-schema";
import { normalisePost, qualityIssues } from "./quality";

const wordPost: PostInput = {
  format: "carousel",
  theme: "light",
  topic: "t",
  caption: "Trzy słowa z arkusza.",
  hashtags: [],
  slides: [
    { kind: "cover", title: "x" },
    { kind: "word", en: "energy", pl: "energia", ipa: "/ˈenədʒi/", example: "Solar energy is cheap." },
    { kind: "word", en: "interior", pl: "wnętrze", ipa: "/ɪnˈtɪəriə/ /ɪnˈtɪriər/" },
    { kind: "cta", text: "Zapisz!" },
  ],
};

describe("generator quality checks", () => {
  it("demands every briefed word with an example and a single IPA", () => {
    const issues = qualityIssues(wordPost, { kind: "word", words: ["energy", "interior", "western"] });
    expect(issues).toEqual([
      "brak slajdu word dla „western”",
      "slides.2: word „interior” wymaga example (jedno zdanie ze słowem)",
      "slides.2: ipa ma być jednym zapisem w ukośnikach, np. /ˈwestən/",
    ]);
  });

  it("checks that the quiz keeps the briefed answer at the right index and the caption talks about English", () => {
    const quiz: PostInput = { ...wordPost, format: "single", caption: "W tym poście wyjaśniamy. #angielski", slides: [{ kind: "quiz", question: "a ___", options: ["successor", "predecessor"], answer: 0, reveal: true }] };
    expect(qualityIssues(quiz, { kind: "quiz", prompt: "a ___", answer: "predecessor" })).toEqual([
      "answer wskazuje „successor”, a poprawna to „predecessor”",
      "caption mówi o poście/karuzeli zamiast o angielskim; usuń te słowa",
      "hashtagi idą do pola hashtags, nie do caption",
    ]);
    expect(normalisePost(quiz).slides[0]).toMatchObject({ reveal: false });
  });

  it("rejects carousels that do not end with cta and prose cut off mid-sentence", () => {
    const cut: PostInput = { ...wordPost, slides: [{ kind: "cover", title: "x", subtitle: "Zrozumienie medy" }, { kind: "rule", title: "r", body: "Pełne zdanie.", example: "Inne zdanie." }] };
    expect(qualityIssues(cut, { kind: "mistake", correction: "c" })).toEqual([
      "brak slajdu mistake",
      "ostatni slajd karuzeli musi być cta",
      "slides.0: tekst urwany w pół zdania („…Zrozumienie medy”); skróć go, żeby kończył się kropką",
      "slides.1: rule.example („Inne zdanie.”) musi wystąpić dosłownie w body",
    ]);
  });

  it("resets CTA copy to the brand defaults", () => {
    expect(normalisePost(wordPost).slides[3]).toEqual({ kind: "cta" });
  });
});

describe("generation schema", () => {
  it("makes example and ipa mandatory on word slides for the model", async () => {
    const { generationSchema } = await import("./ollama");
    const schema = generationSchema() as { properties: { slides: { items: { oneOf: Array<{ properties: { kind: { const: string } }; required: string[] }> } } } };
    const word = schema.properties.slides.items.oneOf.find((slide) => slide.properties.kind.const === "word");
    expect(word?.required).toEqual(expect.arrayContaining(["example", "ipa", "en", "pl"]));
  });
});
