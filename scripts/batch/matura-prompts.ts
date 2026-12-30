/** Prompts for the matura item generator: one slot = unit × format, briefed from the CKE analysis. */
export type Slot = { unitId: string; format: "wordform" | "open_cloze" | "transform" | "gramm" | "translate"; focus: string };

const UNIT_FOCUS: Record<string, string> = {
  G1: "past modals: must have / can't have / might have / should have / needn't have + past participle",
  G2: "wish / if only / would rather / it's high time + correct tense",
  G3: "conditionals: second, third and mixed",
  G4: "passive voice in all tenses, have something done",
  G5: "reported speech and reporting verbs (accuse sb of, deny -ing, suggest -ing, congratulate sb on)",
  G6: "verb patterns: -ing vs to-infinitive vs object + to (avoid, manage, regret, remind sb to)",
  G7: "preposition vs conjunction (despite / although, because of / because, during / while)",
  G8: "inversion and emphasis (Not only…, Hardly…when, It was … that)",
  G9: "dependent prepositions, phrasal verbs, collocations (rely on, take up, make an effort)",
  G10: "quantifiers and comparison (hardly any, the more… the more, far/much + comparative)",
  S1: "adverbs with -ly and spelling changes (happily, terribly, publicly)",
  S2: "abstract nouns (-ness, -ity, -ment, -ance, -ence, -ion, -ship)",
  S3: "adjectives (-ful, -less, -ous, -ive, -able, -al) and confusing pairs (economic/economical)",
  S4: "verbs with prefixes and suffixes (-ise, -en, en-, re-, over-, mis-)",
};

const FORMAT_RULES: Record<Slot["format"], string> = {
  wordform:
    'Word formation (CKE task 8). stem: one B2 sentence with exactly one gap "___". words: [the base word in CAPITALS]. The student must change the form of that word. accepted: all correct forms.',
  open_cloze:
    'Open cloze (CKE task 8). stem: one B2 sentence with exactly one gap "___" for ONE word (preposition, particle, auxiliary, linker, article). words: []. accepted: every word that fits.',
  transform:
    'Key word transformation (CKE task 9). sourceSentence: a full B2 sentence. keyword: one word in CAPITALS that must be used unchanged. stem: a second sentence with the same meaning and one gap "___" for 2–5 words including the keyword. wordLimit: 5.',
  gramm:
    'Gap fill with given words (CKE task 9). stem: one sentence with a gap "___". words: 2–4 base words in brackets order that must be used in a changed form (e.g. ["be","not","inform"]). wordLimit: 5. accepted: all correct 2–5 word answers.',
  translate:
    'Partial translation (CKE task 9). stem: one English sentence with a gap "___". plFragment: the Polish fragment (2–5 words) the student translates into the gap. wordLimit: 5. accepted: all correct English versions.',
};

export function generatePrompt(slot: Slot, avoid: string[]): string {
  return `You write original exercises for the Polish matura exam in English (poziom rozszerzony, CEFR B2) for an 18-year-old student.
Topic of the exercise: ${UNIT_FOCUS[slot.unitId] ?? slot.unitId}. Concrete focus: ${slot.focus}.
Format: ${FORMAT_RULES[slot.format]}
Requirements:
- Natural, modern context (study, work, technology, travel, environment, health, culture). Never copy sentences from coursebooks or exam papers.
- Exactly one gap "___" in stem. The answer must be fully determined by the context; list every acceptable answer in "accepted" (lower case, no punctuation).
- "rejected": 2–3 typical wrong answers of Polish students, each with a short reason IN POLISH.
- "rule": IN POLISH, 3–4 short lines: the rule; "Tu: ..." why it applies here; "Pułapka: ..." the typical mistake; "Przykład: ..." one more English example.
${avoid.length ? `- Do not reuse these sentences or contexts:\n${avoid.map((s) => `  * ${s}`).join("\n")}` : ""}`;
}

export function solvePrompt(item: { format: string; stem: string; sourceSentence?: string | null; keyword?: string | null; words?: string[]; plFragment?: string | null; wordLimit?: number | null }): string {
  const parts = [`Solve this Polish matura (B2) exercise. Give your single best answer for the gap "___" (only the missing words, lower case).`];
  if (item.sourceSentence) parts.push(`Original sentence: ${item.sourceSentence}`);
  if (item.keyword) parts.push(`Use the word: ${item.keyword} (unchanged).`);
  if (item.format === "wordform" && item.words?.length) parts.push(`Change the form of: ${item.words[0]}`);
  if (item.format === "gramm" && item.words?.length) parts.push(`Use these words in a correct form: ${item.words.join(", ")}`);
  if (item.format === "open_cloze") parts.push("Exactly one word.");
  if (item.plFragment) parts.push(`Translate into the gap: ${item.plFragment}`);
  if (item.wordLimit) parts.push(`At most ${item.wordLimit} words.`);
  parts.push(`Sentence: ${item.stem}`);
  parts.push('Return JSON {"answer": "...", "unsure": true|false}. Set unsure=true if more than one answer seems equally possible or the sentence is unclear.');
  return parts.join("\n");
}

/** Slot plan: the five grammar areas CKE tests every session get the most items. */
export function buildSlots(): Slot[] {
  const slots: Slot[] = [];
  const add = (unitId: string, format: Slot["format"], focuses: string[]) => focuses.forEach((focus) => slots.push({ unitId, format, focus }));
  const grammar = ["G1", "G2", "G3", "G4", "G5", "G6", "G7", "G8", "G9", "G10"];
  for (const unitId of grammar) {
    add(unitId, "transform", [UNIT_FOCUS[unitId]]);
    add(unitId, "gramm", [UNIT_FOCUS[unitId]]);
    add(unitId, "translate", [UNIT_FOCUS[unitId]]);
  }
  for (const unitId of ["G6", "G7", "G9", "G10"]) add(unitId, "open_cloze", [UNIT_FOCUS[unitId]]);
  for (const unitId of ["S1", "S2", "S3", "S4"]) add(unitId, "wordform", [UNIT_FOCUS[unitId]]);
  return slots;
}

/** CKE tests these five areas in 6/6 papers; they are repeated in the rotation. */
export const PRIORITY_UNITS = new Set(["G1", "G2", "G4", "G6", "G7", "G9"]);
