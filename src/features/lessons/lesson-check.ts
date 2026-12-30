import { lettersOnly } from "@/features/games/logic/spelling";
import { normalizeAnswer } from "@/lib/answers";
import type { LessonImport } from "./lesson-schema";

const QUIZ_MIN = 4;
const PAIRS_MIN = 6;
const SPELLING_MAX = 16;
const PL_MAX = 40;

export type LessonCheck = {
  stats: {
    words: number;
    idioms: number;
    verbs: number;
    spellingWords: number;
    gaps: number;
    fixes: number;
    statements: number;
    tasks: number;
  };
  warnings: string[];
};

function duplicates(values: readonly string[]): string[] {
  const seen = new Set<string>();
  const repeated = new Set<string>();
  for (const value of values) {
    const key = value.toLowerCase().trim();
    if (seen.has(key)) repeated.add(value);
    seen.add(key);
  }
  return [...repeated];
}

/** Content checks the zod schema cannot express: what each game will actually get from this lesson. */
export function checkLesson(lesson: LessonImport, knownEn: readonly string[] = []): LessonCheck {
  const vocab = lesson.items.filter((item) => item.kind !== "irregular_verb");
  const verbs = lesson.items.filter((item) => item.kind === "irregular_verb");
  const gaps = lesson.exercises.filter((exercise) => exercise.type === "gap");
  const fixes = lesson.exercises.filter((exercise) => exercise.type === "fix");
  const statements = lesson.exercises.filter((exercise) => exercise.type === "tfni");
  const spellingWords = vocab.filter(
    (item) => item.kind === "word" && !item.en.includes(" ") && lettersOnly(item.en).length <= SPELLING_MAX,
  );
  const warnings: string[] = [];

  if (!lesson.title.trim()) warnings.push("Brak tytułu lekcji.");
  if (!lesson.notesMd.trim()) warnings.push("Brak notatki dla ucznia (notesMd).");
  if (lesson.tasks.length === 0) warnings.push("Brak pracy domowej (tasks).");
  if (vocab.length < QUIZ_MIN) warnings.push(`Quiz potrzebuje min. ${QUIZ_MIN} słówek/idiomów, jest ${vocab.length}.`);
  else if (vocab.length < PAIRS_MIN) warnings.push(`Dopasowywanie i Memory mają pełną rundę od ${PAIRS_MIN} słówek, jest ${vocab.length}.`);
  if (gaps.length + fixes.length === 0) warnings.push("Brak luk i zdań do poprawy: gra „Luki” będzie pusta.");

  for (const en of duplicates(lesson.items.map((item) => item.en))) warnings.push(`Powtórzone słówko: „${en}”.`);
  for (const pl of duplicates(vocab.map((item) => item.pl))) warnings.push(`Dwa słówka mają to samo tłumaczenie „${pl}” (quiz i dopasowywanie będą niejednoznaczne).`);

  const known = new Set(knownEn.map((en) => en.toLowerCase().trim()));
  for (const item of lesson.items) {
    if (known.has(item.en.toLowerCase().trim())) warnings.push(`„${item.en}” było już w poprzedniej lekcji.`);
    if (item.pl.length > PL_MAX) warnings.push(`Długie tłumaczenie „${item.en}” (${item.pl.length} znaków); karty lepiej działają z krótkim.`);
    if (item.kind === "idiom" && !item.example) warnings.push(`Idiom „${item.en}” bez przykładu.`);
    if (item.kind === "irregular_verb" && (!item.past || !item.pastParticiple)) warnings.push(`Czasownik „${item.en}” bez II lub III formy.`);
  }

  for (const gap of gaps) {
    if (!gap.prompt.includes("___")) warnings.push(`Luka bez „___”: „${gap.prompt}”.`);
  }
  for (const fix of fixes) {
    const prompt = normalizeAnswer(fix.prompt);
    if (fix.answers.some((answer) => normalizeAnswer(answer) === prompt)) warnings.push(`Zdanie do poprawy jest już poprawne: „${fix.prompt}”.`);
  }

  const answers = new Set(statements.map((statement) => statement.answers[0]));
  if (statements.length >= 3 && answers.size === 1) warnings.push(`Wszystkie zdania P/F/BI mają tę samą odpowiedź (${[...answers][0]}).`);
  for (const statement of statements) {
    if (!statement.explanation) warnings.push(`Zdanie P/F/BI bez wyjaśnienia: „${statement.prompt}”.`);
  }
  for (const question of lesson.exercises.filter((exercise) => exercise.type === "mc")) {
    if (!question.explanation) warnings.push(`Pytanie A–D bez wyjaśnienia: „${question.prompt}”.`);
  }

  return {
    stats: {
      words: vocab.length - lesson.items.filter((item) => item.kind === "idiom").length,
      idioms: lesson.items.filter((item) => item.kind === "idiom").length,
      verbs: verbs.length,
      spellingWords: spellingWords.length,
      gaps: gaps.length,
      fixes: fixes.length,
      statements: statements.length,
      tasks: lesson.tasks.length,
    },
    warnings,
  };
}
