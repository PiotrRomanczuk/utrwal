import { isAnswerCorrect, normalizeAnswer } from "@/lib/answers";
import { checkLesson } from "../lesson-check";
import type { FixedExercise } from "./errors-to-fix";
import { exerciseIssues } from "./exercise-issues";
import { parsePlanStages } from "./plan-minutes";
import type { PrepareBrief, PreparedLesson } from "./types";

export const MIN_EXERCISES = 8;
export const LESSON_MINUTES = 60;
const MAX_CORRECTIONS = 8;

/** The fixed exercise appears verbatim: same type and prompt, every fixed answer accepted. */
export function hasFixed(lesson: Pick<PreparedLesson, "exercises">, fixed: FixedExercise): boolean {
  return lesson.exercises.some(
    (exercise) => exercise.type === fixed.type && normalizeAnswer(exercise.prompt) === normalizeAnswer(fixed.prompt) && fixed.answers.every((answer) => isAnswerCorrect(answer, exercise.answers)),
  );
}

const plain = (markdown: string) => normalizeAnswer(markdown.replace(/[*~=_`]/g, " "));
const englishWords = (text: string) => new Set(plain(text).match(/[a-z']{3,}/g) ?? []);

/** Mistakes from the brief as wrong/right text pairs (app stems filled with the answers). */
export function briefMistakes(brief: Pick<PrepareBrief, "digest" | "appErrors">): Array<{ wrong: string; right: string }> {
  const fromApp = brief.appErrors.map((error) => {
    const fill = (word: string) => (error.prompt.includes("___") ? error.prompt.replace("___", word) : word);
    return { wrong: fill(error.answer), right: fill(error.expected[0]) };
  });
  return [...(brief.digest?.errors ?? []), ...fromApp];
}

const fragments = (markdown: string, mark: RegExp) => [...markdown.matchAll(mark)].map((match) => plain(match[1])).filter((text) => text.length > 1);
const contains = (text: string, fragment: string) => ` ${text} `.includes(` ${fragment} `);

/**
 * "Mówimy **right**, nie ~~wrong~~." is real when the bold part comes from a mistake's correct side
 * and the struck part (if any) from its wrong side. Unformatted: it quotes a whole mistake or shares
 * at least half of its English words.
 */
export function isRealCorrection(correction: string, mistakes: ReadonlyArray<{ wrong: string; right: string }>): boolean {
  const text = plain(correction);
  const words = englishWords(correction);
  const bold = fragments(correction, /\*\*(.+?)\*\*/g);
  const struck = fragments(correction, /~~(.+?)~~/g);
  return mistakes.some(({ wrong, right }) => {
    const [w, r] = [plain(wrong), plain(right)];
    if (bold.length) return bold.some((part) => contains(r, part)) && struck.every((part) => contains(w, part));
    if ((w.length > 1 && text.includes(w)) || (r.length > 1 && text.includes(r))) return true;
    const own = new Set([...englishWords(wrong), ...englishWords(right)]);
    const shared = [...own].filter((word) => words.has(word)).length;
    return own.size > 0 && shared / own.size >= 0.5;
  });
}

function planIssues(planMd: string): string[] {
  const { stages, total } = parsePlanStages(planMd);
  if (!stages.length) return ["planMd: brak etapów z minutami (nagłówki „## 0–5 · Etap” albo tabela z kolumną „min”)."];
  return total === LESSON_MINUTES ? [] : [`planMd: etapy sumują się do ${total} min, a lekcja trwa ${LESSON_MINUTES} min.`];
}

/** Exam formats the model must use: e8 = word formation (ROOT); matura-r = word formation, keyword transformation or translation. */
function trackIssues(brief: PrepareBrief, lesson: PreparedLesson): string[] {
  const prompts = lesson.exercises.filter((exercise) => exercise.type === "gap").map((exercise) => exercise.prompt);
  const wordFormation = prompts.filter((prompt) => /\([A-Z]{3,}\)/.test(prompt)).length;
  if (brief.student.track === "e8" && wordFormation < 2) return ["Ścieżka e8: potrzebne min. 2 ćwiczenia słowotwórcze z rdzeniem w nawiasie WIELKIMI literami, np. „(COURAGE)”."];
  if (brief.student.track !== "matura-r") return [];
  const issues: string[] = [];
  const matura = prompts.filter((prompt) => /\([A-Z]{3,}\)|\b[A-Z]{3,}\b|\([^)]*[ąćęłńóśźż][^)]*\)/.test(prompt)).length;
  if (matura < 3) issues.push("Matura rozszerzona: potrzebne 3–5 ćwiczeń w formatach maturalnych (transformacja ze słowem kluczem WIELKIMI literami, słowotwórstwo (ROOT), tłumaczenie fragmentu w nawiasie).");
  if (brief.maturaUnit && !lesson.planMd.includes(brief.maturaUnit.id)) issues.push(`planMd: wspomnij dział książki maturalnej ${brief.maturaUnit.id} („${brief.maturaUnit.title}”).`);
  return issues;
}

/**
 * Check A: lesson-check warnings + plan minutes = 60 + fixed exercises verbatim + ≥ 8 exercises +
 * only real corrections + track formats. Issues are fed back to the writer by generateJson.
 */
const DAY_MONTH = /lekcji (\d{1,2})\.(\d{1,2})/g;
const EMPTY_MATERIAL = /\*\*Materiał:\*\*\s*(?:$|\n|\*\*)/;

/** Homework names the lesson by date ("lekcji 28.10") and must name this one; the plan never leaves "Materiał:" empty. */
export function dateAndMaterialIssues(lesson: PreparedLesson): string[] {
  const [, month, day] = lesson.lessonDate.split("-").map(Number);
  const issues: string[] = [];
  for (const task of lesson.tasks) {
    const text = typeof task === "string" ? task : task.text;
    for (const match of text.matchAll(DAY_MONTH)) {
      if (Number(match[1]) !== day || Number(match[2]) !== month) issues.push(`Zadanie podaje złą datę lekcji („${match[0]}”); ta lekcja to ${day}.${String(month).padStart(2, "0")}.`);
    }
  }
  if (EMPTY_MATERIAL.test(lesson.planMd)) issues.push("Plan ma pusty „Materiał:”: wpisz cały tekst lub przykłady do pokazania.");
  return issues;
}

// The note opens at the start of the lesson ("Dzisiejsza lekcja"), so it must not narrate it as already done.
const PAST_HEADING = /^#+\s*co zrobiliśmy/im;
const PAST_WE = /\b\p{L}+(?:liśmy|łyśmy)\b/giu;

/** A prepared note is read before, during and after the lesson: "## Na tej lekcji", present tense. */
export function notesTenseIssues(notesMd: string): string[] {
  const issues: string[] = [];
  if (PAST_HEADING.test(notesMd)) issues.push("Notatka zaczyna się od „Co zrobiliśmy”, a uczeń czyta ją przed lekcją: użyj „## Na tej lekcji”.");
  const past = [...new Set(notesMd.match(PAST_WE) ?? [])];
  if (past.length > 0) issues.push(`Notatka w czasie przeszłym (${past.slice(0, 3).join(", ")}): pisz w czasie teraźniejszym („ćwiczymy”, „poznajesz”).`);
  return issues;
}

export function checkPrepared(lesson: PreparedLesson, brief: PrepareBrief, fixed: readonly FixedExercise[]): string[] {
  const issues = [...checkLesson(lesson, brief.knownItems).warnings];
  if (lesson.lessonDate !== brief.lessonDate) issues.push(`lessonDate musi być ${brief.lessonDate}.`);
  issues.push(...planIssues(lesson.planMd));
  if (lesson.exercises.length < MIN_EXERCISES) issues.push(`Za mało ćwiczeń: ${lesson.exercises.length} (min ${MIN_EXERCISES}).`);
  lesson.exercises.forEach((exercise, index) => issues.push(...exerciseIssues(exercise, `Ćwiczenie ${index + 1}`)));
  for (const exercise of fixed) {
    if (!hasFixed(lesson, exercise)) issues.push(`Brak stałego ćwiczenia z błędu ucznia; wstaw je bez zmian: ${JSON.stringify(exercise)}`);
  }
  const mistakes = briefMistakes(brief);
  if (lesson.corrections.length > MAX_CORRECTIONS) issues.push(`Za dużo poprawek: ${lesson.corrections.length} (max ${MAX_CORRECTIONS}).`);
  for (const correction of lesson.corrections) {
    if (!isRealCorrection(correction, mistakes)) issues.push(`Poprawka nie pochodzi z błędów ucznia w briefie (usuń ją): „${correction}”.`);
  }
  issues.push(...trackIssues(brief, lesson), ...dateAndMaterialIssues(lesson), ...notesTenseIssues(lesson.notesMd));
  return issues;
}
