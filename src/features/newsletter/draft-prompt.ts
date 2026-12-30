import { z } from "zod";
import type { Mistake } from "./content";

/** What the model writes; the mistake and the words come from the pool and the dictionary, never from the model. */
export const draftTextSchema = z.object({
  subject: z.string().trim().min(10).max(70),
  preheader: z.string().trim().min(10).max(110),
  paragraphs: z.array(z.string().trim().min(20).max(400)).min(2).max(3),
});
export type DraftText = z.infer<typeof draftTextSchema>;

const RULES = `You write the opening of a weekly Polish e-mail newsletter "Ściąga tygodnia" about one typical mistake Poles make in English.
Readers: everyone from 14-year-olds before the egzamin ósmoklasisty to adults using English at work. Write to an adult, simply and in a friendly, colleague-like tone, so a teenager feels taken seriously.
Rules:
- Polish, informal "ty" to the reader, "my" when talking about the mistake ("robimy to wszyscy"). No judging, no lecturing.
- Gender-neutral Polish: no "powinieneś/powinnaś", "zrobiłeś"; use "mówisz", "warto", "spróbuj".
- Everyday Polish, short sentences (max 2 lines each), light humour. No youth slang, no swearing, no "Hej dzieciaki", no corporate language, no emoji.
- English only when quoting the mistake or the correct form; put the correct form in **bold**.
- Grammar terms only in brackets after explaining the meaning, e.g. "(to present perfect, ale nazwa nie jest ważna)".
- Mixed everyday situations, e.g. "na spotkaniu, na lekcji albo na wakacjach".
- No promises like "płynny angielski w 30 dni"; no exclamation marks in the subject.
Return JSON: subject (a hook <= 60 chars, quoting the wrong form is good, e.g. „I'm agree” brzmi logicznie), preheader (one sentence <= 100 chars continuing the hook),
paragraphs (2-3 paragraphs, each <= 350 chars): 1) the rule with the correct form in **bold**, 2) why Poles make this mistake, 3) optional: one more example or a tip for remembering.
Do not add a greeting or a sign-off; the e-mail adds them.`;

export function draftPrompt(mistake: Mistake): string {
  return `${RULES}

Mistake: ${JSON.stringify(mistake.wrong)}
Correct: ${JSON.stringify(mistake.right)}
Short explanation (Polish, use it as the core, rewrite it in the tone above): ${JSON.stringify(mistake.why)}`;
}

const normalise = (text: string) => text.replace(/[’‘]/g, "'").replace(/[.!?]+$/, "").trim().toLowerCase();

/** Checks the schema cannot express; the problems go back to the model. */
export function draftIssues(draft: DraftText, mistake: Mistake): string[] {
  const issues: string[] = [];
  if (draft.subject.includes("!")) issues.push("subject: no exclamation marks");
  const bold = draft.paragraphs.flatMap((paragraph) => [...paragraph.matchAll(/\*\*(.+?)\*\*/g)].map((match) => normalise(match[1])));
  if (!bold.some((text) => text.includes(normalise(mistake.right)))) {
    issues.push(`paragraphs: put the correct form in bold, e.g. **${mistake.right}**`);
  }
  return issues;
}

/** When Ollama is off or keeps failing, the draft still exists and the teacher writes the text in the panel. */
export function fallbackText(mistake: Mistake): DraftText {
  return {
    subject: `„${mistake.wrong.replace(/\.$/, "")}”? Prawie.`,
    preheader: `Poprawnie: ${mistake.right} Wyjaśnienie w 30 sekund.`,
    paragraphs: [mistake.why],
  };
}
