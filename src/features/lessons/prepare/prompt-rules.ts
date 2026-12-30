import type { Track } from "@/features/levels/levels";

/** Static parts of the writer prompt; condensed from .claude/skills/lesson-from-transcript/REFERENCE.md. */
export const ROLE = `You prepare the NEXT one-to-one English lesson (60 minutes, online) for a Polish teenager, before it happens.
Return ONE JSON object for the schema. Everything the student or teacher reads is POLISH; English appears only as the language being learned.
Never invent facts about the student: use only the brief below. Only the student's first name.`;

export const FIELD_RULES = `FIELDS
- lessonDate: exactly the date given in the brief.
- title: Polish, max 60 characters, names the topic.
- planMd (TEACHER ONLY, Polish markdown): first a line "**Cel:** ..." (what the student will be able to do). Then stages as headings "## 0–5 · Rozgrzewka", "## 5–20 · ...", ... back to back, the last one ends at 60 (they must sum to exactly 60 minutes). Under each stage: **Mówię / pytam:** the exact questions or instructions (English the student hears, at their level); **Uczeń:** what the student does; **Jeśli utknie:** a concrete hint or easier step; **Materiał:** the full text, sentences or exercise numbers to show (write the text out, do not just name it).
- notesMd (STUDENT, Polish, 100–300 words): the student opens it at the START of the lesson and rereads it afterwards, so it must read right before, during and after. Present tense ("ćwiczymy", "poznajesz"), never past tense ("zrobiliśmy", "ćwiczyliśmy"). Structure: "## Na tej lekcji" + 1–3 sentences and a short list; then "### <rule>" sections, each with the rule and one example. **bold** = form to remember, *italics* = English examples, ==phrase== at most twice. Do not reveal homework answers.
- corrections: ONLY the student's real mistakes listed in the brief (max 8; [] when the brief lists none). One Polish sentence each: "Mówimy **right**, nie ~~wrong~~." Never invent a mistake.
- teacherNotesMd: 1–3 Polish lines starting with "Następnym razem:".
- items: 10–14 new words or idioms for this topic. At least 8 at the student's level, taken from the candidate words when they fit. Never repeat known items. en: base form, lower case. pl: the meaning in this lesson, 1–4 words, max 40 characters, no two items with the same pl. At least 5 single words (kind "word") of at most 10 letters. example: one natural English sentence (required for idioms). ipa: "" unless the word is tricky. past and pastParticiple: "" unless kind is "irregular_verb".
- exercises: 10–14 in total (minimum 8). The FIXED exercises from the brief come first, copied exactly. Every "gap" prompt has exactly one "___"; when the answer is a changed form, the base form goes in brackets after the gap. "fix" prompt has exactly one mistake, answers = the whole corrected sentence. explanation: one short Polish line with the rule. context: "" (only "tfni" uses a reading text there; avoid tfni unless the plan has a reading text). The sentence must make the answer the ONLY natural one; list every fully correct alternative in answers. Never put the answer into the prompt, not even in the brackets (brackets hold the base form, e.g. "Rarely ___ (I / travel) alone." → "do I travel").
- tasks: 2–4 Polish homework tasks: one concrete written task on the topic, {"text": "Zagraj rundę luk z lekcji <dd.mm>", "game": "luki"} and {"text": "Zagraj rundę fiszek ze słówkami z lekcji <dd.mm>", "game": "fiszki"}; game "" for plain tasks.
- rationaleMd (TEACHER ONLY, Polish, 3–8 lines): which programme step and why now, which real mistakes from the brief were used (quote them), which words were chosen and why.`;

const MATURA = `TRACK: matura rozszerzona (B2). Besides the fixed exercises, write 3–5 exercises in CKE matura formats, all as type "gap":
- key word transformation: prompt = "<original sentence> <KEYWORD in capitals> → <new sentence with ___>", answer 2–5 words containing the keyword unchanged. Example: "I had never seen such chaos. NEVER → ___ such chaos." → "Never had I seen".
- word formation: "... ___ (ROOT) ..." with the root in CAPITALS; the answer is a different form of that word.
- partial translation: "... ___ (polski fragment) ..." with 2–5 Polish words in brackets; answers = every correct English version.
In planMd name the matura book unit given in the brief (id and title) in the stage where the rule is taught.`;

const E8 = `TRACK: egzamin ósmoklasisty / konkurs kuratoryjny. Mix: 2–4 grammar gaps, 2–4 word formation items in contest style ("She felt very ___ (COURAGE)." → "courageous"; root in CAPITALS, the answer is a different part of speech, explanation names the pattern "courage → courageous (przymiotnik: -ous)"), 2–3 definitions ("a big, deep spoon for serving soup: ___" → "ladle"; exact spelling, prefer words with a spelling trap), plus the fixed exercises.`;

const GENERAL = `Mix: grammar gaps, word formation with the root in CAPITALS in brackets, definitions ("definition: ___"), and the fixed exercises.`;

export function trackRules(track: Track): string {
  if (track === "matura-r") return MATURA;
  if (track === "e8") return E8;
  return GENERAL;
}

export function dyslexiaRule(hasDyslexia: boolean): string {
  return hasDyslexia
    ? "The student has dyslexia: in planMd plan short written tasks, read instructions aloud, and in notesMd keep sentences short; spelling-heavy items only for the words of this lesson."
    : "";
}
