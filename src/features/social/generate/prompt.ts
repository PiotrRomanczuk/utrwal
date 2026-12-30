import { isSiteShown } from "../site";
import type { Brief } from "./briefs";

const RULES = `You write Instagram posts for Polish teenagers (13-19) learning English for the egzamin ósmoklasisty and matura rozszerzona.
Output exactly one post as JSON matching the schema. Rules:
- Polish for everything addressed to the reader (titles, notes, rule bodies, captions, quiz questions); English only for the words, sentences and options being taught. Never mix languages inside one sentence except to quote English.
- Level B2 at most: short, natural English sentences a 16-year-old reads without a dictionary. No idioms unless the post is about them.
- Keep texts SHORT, well under the limits (text that reaches a limit gets cut mid-sentence and is rejected): cover title <= 60 chars, subtitle <= 90 (one sentence); word.en <= 40, word.pl <= 50, word.example <= 100, ipa with slashes <= 40; mistake.wrong/right <= 80, note <= 120 (one sentence); rule.title <= 50, body <= 200 (two or three sentences), example <= 100 and it MUST appear verbatim inside body; quiz.question <= 100, 2-4 options <= 40 chars each, answer is the 0-based index of the correct option; cta has no fields.
- Never mention a student, a lesson, a worksheet, a date or "my student". Never invent CEFR quotes.
- caption: 2-4 Polish sentences, friendly, no hashtags inside; hashtags: 3-6 like #angielski #matura #egzaminósmoklasisty.
- theme: "light". Do not add emoji. Do not talk about "this post", "carousel" or "slides"; talk about English.
- cta slides: {"kind":"cta"} only, no text.`;

/** Until the site is live (SHOW_SITE off) nothing may send readers to a link. */
const NO_SITE_RULE = `
- No links, no website and no "link w bio" / "link w opisie": the website is not live yet. If the caption ends with a call to action, ask to follow, save or answer in the comments.`;

export function promptRules(showSite = isSiteShown()): string {
  return showSite ? RULES : `${RULES}${NO_SITE_RULE}`;
}

export function briefPrompt(brief: Brief): string {
  switch (brief.kind) {
    case "word":
      return `${promptRules()}

Post type: carousel, format "carousel", 6 slides in this exact order: cover, word, word, word, rule, cta.
Teach these three B2 words from the matura rozszerzona papers: ${brief.words.join(", ")}.
Each word slide: en = the word exactly as given, pl = Polish meaning (short), ipa = ONE British IPA transcription in slashes (e.g. /ˈwestən/), example = REQUIRED, one English sentence <= 120 chars containing the word exactly in that form.
The cover promises something concrete (e.g. "3 słowa z arkusza, które gubią punkty"). The rule slide gives one practical tip in Polish connecting the three words (collocation, word family or typical exam context), with example = one short English phrase that appears verbatim in body.`;
    case "mistake":
      return `${promptRules()}

Post type: carousel, format "carousel", 4 slides in this exact order: cover, mistake, rule, cta.
Base the post on this anonymised correction from a lesson (Markdown: **bold** = correct, ~~strike~~ = wrong): ${JSON.stringify(brief.correction)}
mistake.wrong = a natural English sentence a Polish learner would say with that error; mistake.right = the corrected sentence; note = one Polish sentence explaining why. The rule slide generalises the point in Polish with one English example phrase (example must appear verbatim in body).`;
    case "quiz":
      return `${promptRules()}

Post type: single, format "single", exactly 1 slide of kind "quiz".
Turn this gap exercise into a quiz: sentence = ${JSON.stringify(brief.prompt)}, correct answer = ${JSON.stringify(brief.answer)}${brief.explanation ? `, teacher note = ${JSON.stringify(brief.explanation)}` : ""}.
question = the English sentence with the gap shown as "___" (keep it <= 120 chars; shorten the sentence if needed, keep the gap). options = the correct answer plus two plausible wrong English words of the same part of speech, shuffled; answer = index of the correct one. caption must start with the solution ("Odpowiedź: ...") and one Polish sentence of explanation.`;
  }
}
