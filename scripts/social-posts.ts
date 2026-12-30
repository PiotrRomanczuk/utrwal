import { readFileSync } from "node:fs";
import { config } from "dotenv";

config({ path: ".env.local", quiet: true });

/**
 * Usage: npm run social:check -- <posts.json>     validate schema + privacy (reads student names from the DB)
 *        npm run social:import -- <posts.json>    same checks, then save every post as a draft
 * Privacy errors always stop the import; warnings are printed for the teacher to judge.
 * Content-plan posts may carry plannedAt (Warsaw time), platforms, series, captionShort and production
 * (features/social/plan-schema.ts); a planned draft keeps its slot as scheduled_at until it is approved.
 */
async function main() {
  const [mode, file] = process.argv.slice(2);
  if (!file || (mode !== "check" && mode !== "import")) {
    console.error("Usage: npm run social:check -- <plik.json>  |  npm run social:import -- <plik.json>");
    process.exit(1);
  }
  const { planBatch } = await import("../src/features/social/plan-schema");
  const { fromWarsawLocal } = await import("../src/features/social/schedule");
  const { checkPrivacy } = await import("../src/features/social/privacy");
  const parsed = planBatch.safeParse(JSON.parse(readFileSync(file, "utf8")));
  if (!parsed.success) {
    console.error("Plik nie pasuje do schematu postów:");
    console.error(parsed.error.issues.map((issue) => `- ${issue.path.join(".")}: ${issue.message}`).join("\n"));
    process.exit(1);
  }

  const { db, pool } = await import("../src/db/client");
  const { socialPosts, students } = await import("../src/db/schema");
  const names = (await db.select({ firstName: students.firstName }).from(students)).map((row) => row.firstName);

  let hasErrors = false;
  for (const [index, post] of parsed.data.posts.entries()) {
    const { errors, warnings } = checkPrivacy(post, names);
    console.log(`${index + 1}. ${post.plannedAt ? `${post.plannedAt.replace("T", " ")} ` : ""}[${post.format}, ${post.slides.length} sl.] ${post.topic}`);
    for (const error of errors) console.log(`   BŁĄD: ${error}`);
    for (const warning of warnings) console.log(`   uwaga: ${warning}`);
    hasErrors ||= errors.length > 0;
  }
  if (hasErrors) {
    console.error("Są błędy prywatności: nic nie zapisano.");
    await pool.end();
    process.exit(1);
  }
  if (mode === "import") {
    const rows = parsed.data.posts.map(({ plannedAt, ...post }) => ({ ...post, status: "draft" as const, videoStatus: post.format === "reel" ? ("todo" as const) : null, scheduledAt: plannedAt ? fromWarsawLocal(plannedAt) : null }));
    await db.insert(socialPosts).values(rows);
    console.log(`Zapisane szkice: ${parsed.data.posts.length}. Przejrzyj je w /teacher/social`);
  } else {
    console.log("OK, można importować.");
  }
  await pool.end();
}

main();
