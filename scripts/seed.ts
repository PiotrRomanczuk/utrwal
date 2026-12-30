import { readFileSync } from "node:fs";
import { config } from "dotenv";
import { and, eq, isNull } from "drizzle-orm";
import { contentFile } from "../src/lib/content-file";

config({ path: ".env.local" });

type VerbRow = [en: string, past: string, pastParticiple: string, pl: string];

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, "utf8")) as T;
}

async function main() {
  const { db, pool } = await import("../src/db/client");
  const { items, lessons, students } = await import("../src/db/schema");
  const { studentLevels } = await import("../src/db/schema-levels");
  const { SKILL_IDS } = await import("../src/features/levels/levels");
  const { importToDraft, lessonImport } = await import("../src/features/lessons/lesson-schema");
  const { createLessonFromDraft } = await import("../src/features/lessons/save-lesson");
  const { createAccessToken } = await import("../src/lib/tokens");

  const sharedVerbs = and(isNull(items.studentId), eq(items.kind, "irregular_verb"));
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

  let [student] = await db.select().from(students).where(eq(students.firstName, "Gosia"));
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
  for (const file of ["student-1-weather.json", "student-2-kitchen.json"]) {
    const draft = importToDraft(lessonImport.parse(readJson(`examples/seed/${file}`)));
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
