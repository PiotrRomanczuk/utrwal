import { readFileSync } from "node:fs";
import { config } from "dotenv";
import { and, eq, inArray, isNull, ne } from "drizzle-orm";
import { contentFile } from "../src/lib/content-file";

config({ path: ".env.local" });

type VerbRow = [en: string, past: string, pastParticiple: string, pl: string];

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, "utf8")) as T;
}

async function main() {
  const { db, pool } = await import("../src/db/client");
  const { attempts, itemProgress, items, lessons, students } = await import("../src/db/schema");
  const { studentLevels } = await import("../src/db/schema-levels");
  const { SKILL_IDS } = await import("../src/features/levels/levels");
  const { importToDraft, lessonImport } = await import("../src/features/lessons/lesson-schema");
  const { createLessonFromDraft } = await import("../src/features/lessons/save-lesson");
  const { createAccessToken } = await import("../src/lib/tokens");
  const { seedResetBlocker, seedVerbsBlocker } = await import("../src/lib/seed-guard");

  const drafts = ["student-1-weather.json", "student-2-kitchen.json"].map((file) =>
    importToDraft(lessonImport.parse(readJson(`examples/seed/${file}`))),
  );
  let [student] = await db.select().from(students).where(eq(students.firstName, "Gosia"));
  const sharedVerbs = and(isNull(items.studentId), eq(items.kind, "irregular_verb"));
  const refuse = async (reason: string): Promise<never> => {
    console.error(`db:seed refuses to run: ${reason}. This looks like a database with real data; nothing was changed.`);
    await pool.end();
    return process.exit(1);
  };

  // Both checks run before anything is deleted: a real student may share the sample's first name, and deleting
  // the shared verbs cascades to every student's progress on them (items has no unique key to upsert by).
  if (student) {
    const existing = await db.select({ lessonDate: lessons.lessonDate, title: lessons.title }).from(lessons).where(eq(lessons.studentId, student.id));
    const blocker = seedResetBlocker(existing, drafts);
    if (blocker) await refuse(`${student.firstName} has ${blocker}`);
  }
  const verbIds = db.select({ id: items.id }).from(items).where(sharedVerbs);
  const otherStudents = student ? ne(itemProgress.studentId, student.id) : undefined;
  const otherAttempts = student ? ne(attempts.studentId, student.id) : undefined;
  const progressRows = await db.$count(itemProgress, and(inArray(itemProgress.itemId, verbIds), otherStudents));
  const attemptRows = await db.$count(attempts, and(inArray(attempts.itemId, verbIds), otherAttempts));
  const verbsBlocker = seedVerbsBlocker(progressRows + attemptRows);
  if (verbsBlocker) await refuse(verbsBlocker);

  await db.delete(items).where(sharedVerbs);
  const verbs = readJson<VerbRow[]>(contentFile("seed/irregular-verbs.json"));
  await db.insert(items).values(
    verbs.map(([en, past, pastParticiple, pl], position) => ({
      kind: "irregular_verb" as const,
      en,
      pl,
      past,
      pastParticiple,
      position,
    })),
  );

  if (!student) {
    [student] = await db
      .insert(students)
      .values({
        firstName: "Gosia",
        grade: "kl. 7",
        track: "e8",
        accessToken: createAccessToken(),
        bannerText: "Kartkówka: piątek 9 października",
        bannerDate: "2026-10-09",
        nextLessonDate: "2026-10-07",
      })
      .returning();
  }

  await db.insert(studentLevels).values(SKILL_IDS.map((skill) => ({ studentId: student.id, skill, level: "B1" as const }))).onConflictDoNothing();
  await db.delete(lessons).where(eq(lessons.studentId, student.id));
  for (const draft of drafts) {
    await createLessonFromDraft(db, student.id, draft, true);
  }

  console.log(`Seeded ${verbs.length} shared verbs and 2 lessons for ${student.firstName}.`);
  console.log(`Student page: /u/${student.accessToken.slice(0, 6)}... (full link in the teacher panel)`);
  await pool.end();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
