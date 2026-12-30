import type { PostInput } from "../post-schema";
import type { Brief } from "./briefs";

const IPA = /^\/[^/]{1,38}\/$/;
const META_WORDS = /\b(carousel|karuzel\w*|post|posta|postu|postem|poście|posty|postów|postach|postami|slajd\w*|lektur\w*)\b/iu;

/** Things the schema cannot express: the slides must teach what the brief asked for, in a usable form. */
export function qualityIssues(post: PostInput, brief: Brief): string[] {
  const issues: string[] = [];
  if (brief.kind === "word") {
    const taught = post.slides.flatMap((slide) => (slide.kind === "word" ? [slide.en.toLowerCase()] : []));
    brief.words.filter((word) => !taught.includes(word)).forEach((word) => issues.push(`brak slajdu word dla „${word}”`));
  }
  post.slides.forEach((slide, index) => {
    if (slide.kind !== "word") return;
    if (!slide.example) issues.push(`slides.${index}: word „${slide.en}” wymaga example (jedno zdanie ze słowem)`);
    else if (!slide.example.toLowerCase().includes(slide.en.toLowerCase())) issues.push(`slides.${index}: example nie zawiera słowa „${slide.en}”`);
    if (slide.ipa && !IPA.test(slide.ipa)) issues.push(`slides.${index}: ipa ma być jednym zapisem w ukośnikach, np. /ˈwestən/`);
  });
  if (brief.kind === "mistake" && !post.slides.some((slide) => slide.kind === "mistake")) issues.push("brak slajdu mistake");
  if (brief.kind === "quiz") {
    const quiz = post.slides.find((slide) => slide.kind === "quiz");
    if (!quiz) issues.push("brak slajdu quiz");
    else if (!quiz.options.some((option) => option.toLowerCase() === brief.answer.toLowerCase())) issues.push(`opcje quizu nie zawierają odpowiedzi „${brief.answer}”`);
    else if (quiz.options[quiz.answer].toLowerCase() !== brief.answer.toLowerCase()) issues.push(`answer wskazuje „${quiz.options[quiz.answer]}”, a poprawna to „${brief.answer}”`);
  }
  if (META_WORDS.test(post.caption)) issues.push("caption mówi o poście/karuzeli zamiast o angielskim; usuń te słowa");
  if (post.caption.includes("#")) issues.push("hashtagi idą do pola hashtags, nie do caption");
  if (post.format === "carousel" && post.slides.at(-1)?.kind !== "cta") issues.push("ostatni slajd karuzeli musi być cta");
  post.slides.forEach((slide, index) => {
    if (slide.kind === "rule" && slide.example && !slide.body.toLowerCase().includes(slide.example.toLowerCase())) {
      issues.push(`slides.${index}: rule.example („${slide.example}”) musi wystąpić dosłownie w body`);
    }
    const prose = slide.kind === "cover" ? slide.subtitle : slide.kind === "rule" ? slide.body : slide.kind === "mistake" ? slide.note : undefined;
    if (prose && !/[.!?…”")]$/.test(prose.trim())) issues.push(`slides.${index}: tekst urwany w pół zdania („…${prose.slice(-25)}”); skróć go, żeby kończył się kropką`);
  });
  return issues;
}

/** Fields the model should not decide: CTA copy comes from the brand, a single quiz hides its answer. */
export function normalisePost(post: PostInput): PostInput {
  const slides = post.slides.map((slide) => {
    if (slide.kind === "cta") return { kind: "cta" as const };
    if (slide.kind === "quiz" && post.format === "single") return { ...slide, reveal: false };
    return slide;
  });
  return { ...post, slides };
}
