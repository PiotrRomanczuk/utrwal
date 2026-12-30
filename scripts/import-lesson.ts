import { readFileSync } from "node:fs";
import { config } from "dotenv";
import { eq } from "drizzle-orm";

config({ path: ".env.local" });

/** Usage: npm run import:lesson -- <student first name> <path to lesson.json> */
async function main() {
  const [firstName, file] = process.argv.slice(2);
  if (!firstName || !file) {
    console.error("Usage: npm run import:lesson -- <imię ucznia> <plik.json>");
    process.exit(1);
  }

  const { db, pool } = await import("../src/db/client");
  const { events, students } = await import("../src/db/schema");
  const { importToDraft, lessonImport } = await import("../src/features/lessons/lesson-schema");
  const { createLessonFromDraft } = await import("../src/features/lessons/save-lesson");

  const parsed = lessonImport.safeParse(JSON.parse(readFileSync(file, "utf8")));
  if (!parsed.success) {
    console.error("Plik nie pasuje do schematu lekcji:");
    console.error(parsed.error.issues.map((issue) => `- ${issue.path.join(".")}: ${issue.message}`).join("\n"));
    process.exit(1);
  }

  const matches = await db.select().from(students).where(eq(students.firstName, firstName));
  if (matches.length !== 1) {
    console.error(`Znaleziono ${matches.length} uczniów o imieniu "${firstName}" (potrzebny dokładnie jeden).`);
    process.exit(1);
  }

  // Always a draft: the teacher reviews and publishes in the panel.
  const lessonId = await createLessonFromDraft(db, matches[0].id, importToDraft(parsed.data), false);
  await db.insert(events).values({ actor: "teacher", name: "lesson_imported", studentId: matches[0].id, lessonId });
  console.log(`Szkic lekcji zapisany: /teacher/lessons/${lessonId}`);
  await pool.end();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
