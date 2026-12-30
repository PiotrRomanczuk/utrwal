/** Statements of the same reading text next to each other, in the order the texts first appear; a question without a text stands alone. */
export function groupByText<T extends { context: string | null }>(statements: T[]): T[] {
  const groups = new Map<string | T, T[]>();
  for (const statement of statements) {
    const key = statement.context ?? statement;
    groups.set(key, [...(groups.get(key) ?? []), statement]);
  }
  return [...groups.values()].flat();
}

/** A reading round is a paper: whole texts with all their questions, up to `max` questions (always at least the first text). */
export function takeWholeTexts<T extends { context: string | null }>(questions: T[], max: number): T[] {
  const round: T[] = [];
  const grouped = groupByText(questions);
  for (const [index, question] of grouped.entries()) {
    const startsText = !isSameText(grouped, index);
    const textSize = question.context === null ? 1 : grouped.filter((entry) => entry.context === question.context).length;
    if (startsText && round.length > 0 && round.length + textSize > max) break;
    round.push(question);
  }
  return round;
}

/** True when the statement at `index` is about the same text as the one before it (the student has already read it). */
export function isSameText(statements: { context: string | null }[], index: number): boolean {
  const current = statements[index]?.context;
  return index > 0 && current != null && current === statements[index - 1]?.context;
}

/** Exercise types answered from a reading text (both play in the reading game, never in "Luki"). */
export const READING_TYPES = ["tfni", "mc"] as const;
/** Two exam texts with their questions fit; a round never cuts a text in half. */
export const READING_ROUND_MAX = 20;
export const isReadingType = (type: string): boolean => (READING_TYPES as readonly string[]).includes(type);

const TFNI_CHOICES = [
  { value: "T", label: "Prawda", key: "T" },
  { value: "F", label: "Fałsz", key: "F" },
  { value: "NI", label: "Brak informacji", key: "BI" },
];

export type ReadingChoice = { value: string; label: string; key: string };

/** The buttons of one reading question: T / F / BI, or the four options of an "mc" question keyed A–D. */
export function readingChoices(exercise: { type: string; options?: string[] }): ReadingChoice[] {
  if (exercise.type !== "mc") return TFNI_CHOICES;
  return (exercise.options ?? []).map((label, index) => {
    const letter = String.fromCharCode(65 + index);
    return { value: letter, label, key: letter };
  });
}

/** How a choice reads in feedback and the round summary: "Fałsz", or "B. felt relieved…" for an "mc" question. */
export function choiceLabel(exercise: { type: string; options?: string[] }, value: string): string {
  const choice = readingChoices(exercise).find((entry) => entry.value === value);
  if (!choice) return value;
  return exercise.type === "mc" ? `${choice.value}. ${choice.label}` : choice.label;
}
