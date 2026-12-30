import { existsSync, readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { config } from "dotenv";
import { and, asc, desc, eq, gte, isNull, lt, ne, sql } from "drizzle-orm";

config({ path: ".env.local", quiet: true });

const SINCE_DAYS = 14;
const MAX_MISSES = 40;

/**
 * Usage: npm run lesson:brief -- <imię> --date YYYY-MM-DD [--digest digest.json]
 * Prints the raw brief (JSON) that `lesson:prepare --brief` reads: student, next programme step, the last
 * lesson's "Następnym razem", the Claude digest, wrong answers from games and matura, known words.
 */
async function main() {
  const { positionals, values } = parseArgs({ allowPositionals: true, options: { date: { type: "string" }, digest: { type: "string" } } });
  const [firstName] = positionals;
  if (!firstName || !values.date) throw new Error("Usage: npm run lesson:brief -- <imię> --date YYYY-MM-DD [--digest plik]");
  const lessonDate = values.date;

  const { db, pool } = await import("../src/db/client");
  const { attempts, exercises, items, lessons, students } = await import("../src/db/schema");
  const { programSteps } = await import("../src/db/schema-program");
  const { studentLevels } = await import("../src/db/schema-levels");
  const { maturaAttempts, maturaItems, maturaUnits } = await import("../src/db/schema-matura");
  const { gameMissToError, maturaMissToError, toBriefInput } = await import("../src/features/lessons/prepare/brief-input");

  const [student] = await db.select().from(students).where(and(eq(students.firstName, firstName), eq(students.isActive, true)));
  if (!student) throw new Error(`Brak aktywnego ucznia "${firstName}".`);
  const since = sql`now() - ${`${SINCE_DAYS} days`}::interval`;

  const [levels, [step], [last], known, gameMisses, maturaMisses] = await Promise.all([
    db.select({ skill: studentLevels.skill, level: studentLevels.level }).from(studentLevels).where(eq(studentLevels.studentId, student.id)),
    db.select().from(programSteps).where(and(eq(programSteps.studentId, student.id), isNull(programSteps.doneAt))).orderBy(asc(programSteps.position)).limit(1),
    db.select({ teacherNotesMd: lessons.teacherNotesMd }).from(lessons).where(and(eq(lessons.studentId, student.id), lt(lessons.lessonDate, lessonDate))).orderBy(desc(lessons.lessonDate)).limit(1),
    db.select({ en: items.en }).from(items).where(eq(items.studentId, student.id)),
    db
      .select({ game: attempts.game, type: exercises.type, prompt: exercises.prompt, answers: exercises.answers, explanation: exercises.explanation, en: items.en, answer: attempts.answer })
      .from(attempts)
      .leftJoin(exercises, eq(exercises.id, attempts.exerciseId))
      .leftJoin(items, eq(items.id, attempts.itemId))
      .where(and(eq(attempts.studentId, student.id), eq(attempts.isCorrect, false), gte(attempts.createdAt, since)))
      .orderBy(desc(attempts.createdAt))
      .limit(MAX_MISSES),
    db
      .select({ stem: maturaItems.stem, accepted: maturaItems.accepted, rule: maturaItems.rule, answer: maturaAttempts.answer, unitId: maturaItems.unitId, unitTitle: maturaUnits.title })
      .from(maturaAttempts)
      .innerJoin(maturaItems, eq(maturaItems.id, maturaAttempts.itemId))
      .innerJoin(maturaUnits, eq(maturaUnits.id, maturaItems.unitId))
      .where(and(eq(maturaAttempts.studentId, student.id), ne(maturaAttempts.verdict, "ok")))
      .orderBy(desc(maturaAttempts.createdAt))
      .limit(MAX_MISSES),
  ]);

  const digest = values.digest && existsSync(values.digest) ? (JSON.parse(readFileSync(values.digest, "utf8")) as unknown) : null;
  const brief = toBriefInput({
    student: { firstName: student.firstName, track: student.track, grade: student.grade, hasDyslexia: student.hasDyslexia, profile: student.profile },
    levels: Object.fromEntries(levels.map((entry) => [entry.skill, entry.level])),
    lessonDate,
    step: step ? { position: step.position, title: step.title, grammar: step.grammar, theme: step.theme, output: step.output, notes: step.notes } : null,
    teacherNotesMd: last?.teacherNotesMd ?? null,
    digest,
    appErrors: [...gameMisses.map(gameMissToError).filter((error) => error !== null), ...maturaMisses.map(maturaMissToError)],
    knownItems: [...new Set(known.map((item) => item.en))],
    maturaUnit: weakestUnit(maturaMisses),
  });
  console.log(JSON.stringify(brief, null, 2));
  await pool.end();
}

/** The matura book unit with the most wrong answers: the plan points the student there. */
function weakestUnit(misses: { unitId: string; unitTitle: string }[]): { id: string; title: string } | null {
  const counts = new Map<string, { id: string; title: string; count: number }>();
  for (const miss of misses) {
    const entry = counts.get(miss.unitId) ?? { id: miss.unitId, title: miss.unitTitle, count: 0 };
    counts.set(miss.unitId, { ...entry, count: entry.count + 1 });
  }
  const [top] = [...counts.values()].sort((a, b) => b.count - a.count);
  return top ? { id: top.id, title: top.title } : null;
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
