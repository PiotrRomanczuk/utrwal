import { readFileSync } from "node:fs";
import { config } from "dotenv";
import { eq } from "drizzle-orm";
import { contentFile } from "../src/lib/content-file";

config({ path: ".env.local" });

const DEMO_LESSONS = ["demo-1-travel.json", "demo-2-present-perfect.json"];

/** Recreates the public demo student (fictional "Zosia") and its lessons. Safe to run on production. */
async function main() {
  const { db, pool } = await import("../src/db/client");
  const { students } = await import("../src/db/schema");
  const { studentLevels } = await import("../src/db/schema-levels");
  const { SKILL_IDS } = await import("../src/features/levels/levels");
  const { importToDraft, lessonImport } = await import("../src/features/lessons/lesson-schema");
  const { createLessonFromDraft } = await import("../src/features/lessons/save-lesson");
  const { DEMO_TOKEN } = await import("../src/lib/demo");

  // Lessons, items and attempts cascade with the student.
  await db.delete(students).where(eq(students.accessToken, DEMO_TOKEN));
  const [student] = await db
    .insert(students)
    .values({ firstName: "Zosia", grade: "kl. 7", track: "e8", accessToken: DEMO_TOKEN })
    .returning();
  await db.insert(studentLevels).values(SKILL_IDS.map((skill) => ({ studentId: student.id, skill, level: "A2" as const })));

  for (const file of DEMO_LESSONS) {
    const raw: unknown = JSON.parse(readFileSync(contentFile(`seed/${file}`), "utf8"));
    await createLessonFromDraft(db, student.id, importToDraft(lessonImport.parse(raw)), true);
  }

  console.log(`Demo student ready at /u/${DEMO_TOKEN} with ${DEMO_LESSONS.length} lessons.`);
  await pool.end();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
