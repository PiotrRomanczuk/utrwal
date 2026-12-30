import { config } from "dotenv";
import { desc, eq } from "drizzle-orm";

config({ path: ".env.local", quiet: true });

const RECENT_LESSONS = 3;

/** Usage: npm run student:context -- <student first name>. Prints JSON the lesson skill reads before drafting. */
async function main() {
  const [firstName] = process.argv.slice(2);
  if (!firstName) {
    console.error("Usage: npm run student:context -- <imię ucznia>");
    process.exit(1);
  }

  const { db, pool } = await import("../src/db/client");
  const { items, lessons, students } = await import("../src/db/schema");
  const { studentLevels } = await import("../src/db/schema-levels");

  const matches = await db.select().from(students).where(eq(students.firstName, firstName));
  if (matches.length !== 1) {
    const all = await db.select({ firstName: students.firstName }).from(students);
    console.error(`Znaleziono ${matches.length} uczniów o imieniu "${firstName}" (potrzebny dokładnie jeden).`);
    console.error(`Uczniowie w bazie: ${all.map((student) => student.firstName).join(", ") || "brak"}`);
    process.exit(1);
  }
  const student = matches[0];

  const recent = await db
    .select({
      lessonDate: lessons.lessonDate,
      title: lessons.title,
      isPublished: lessons.isPublished,
      teacherNotesMd: lessons.teacherNotesMd,
    })
    .from(lessons)
    .where(eq(lessons.studentId, student.id))
    .orderBy(desc(lessons.lessonDate))
    .limit(RECENT_LESSONS);
  const known = await db.select({ en: items.en }).from(items).where(eq(items.studentId, student.id));
  const levels = await db.select({ skill: studentLevels.skill, level: studentLevels.level }).from(studentLevels).where(eq(studentLevels.studentId, student.id));

  console.log(
    JSON.stringify(
      {
        firstName: student.firstName,
        grade: student.grade,
        track: student.track,
        levels: Object.fromEntries(levels.map((entry) => [entry.skill, entry.level])),
        nextLessonDate: student.nextLessonDate,
        recentLessons: recent,
        knownItems: [...new Set(known.map((item) => item.en))],
      },
      null,
      2,
    ),
  );
  await pool.end();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
