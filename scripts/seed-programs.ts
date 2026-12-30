import { readFileSync } from "node:fs";
import { config } from "dotenv";
import { eq, sql } from "drizzle-orm";

config({ path: ".env.local" });

/**
 * Usage: npm run db:seed-programs -- <programs.json>
 * Upserts each student's schedule, profile and programme steps (by first name + position).
 * Real programmes live outside the repo; examples/seed/programs.example.json shows the format.
 */
async function main() {
  const [file] = process.argv.slice(2);
  if (!file) {
    console.error("Usage: npm run db:seed-programs -- <programs.json>");
    process.exit(1);
  }

  const { db, pool } = await import("../src/db/client");
  const { students } = await import("../src/db/schema");
  const { programSteps } = await import("../src/db/schema-program");
  const { programSeedFile } = await import("../src/features/program/program-schema");

  const parsed = programSeedFile.safeParse(JSON.parse(readFileSync(file, "utf8")));
  if (!parsed.success) {
    console.error(parsed.error.issues.map((issue) => `- ${issue.path.join(".")}: ${issue.message}`).join("\n"));
    process.exit(1);
  }

  for (const entry of parsed.data.students) {
    const matches = await db.select({ id: students.id }).from(students).where(eq(students.firstName, entry.firstName));
    if (matches.length !== 1) {
      console.error(`Pomijam „${entry.firstName}”: ${matches.length} uczniów o tym imieniu (potrzebny dokładnie jeden).`);
      continue;
    }
    const studentId = matches[0].id;
    await db
      .update(students)
      .set({ lessonWeekday: entry.lessonWeekday, lessonTime: entry.lessonTime, profile: entry.profile })
      .where(eq(students.id, studentId));
    for (const { isDone, ...step } of entry.steps) {
      // A step done earlier keeps its original date; the file only says whether it is done.
      const doneAt = isDone ? sql`coalesce(${programSteps.doneAt}, now())` : null;
      await db
        .insert(programSteps)
        .values({ ...step, studentId, doneAt: isDone ? new Date() : null })
        .onConflictDoUpdate({ target: [programSteps.studentId, programSteps.position], set: { ...step, doneAt } });
    }
    const [{ count }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(programSteps)
      .where(eq(programSteps.studentId, studentId));
    console.log(`${entry.firstName}: ${entry.steps.length} kroków z pliku, ${count} w bazie.`);
  }
  await pool.end();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
