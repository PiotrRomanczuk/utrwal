import { readFileSync } from "node:fs";
import { checkLesson } from "../src/features/lessons/lesson-check";
import { lessonImport } from "../src/features/lessons/lesson-schema";

/**
 * Usage: npm run check:lesson -- <plik.json> [plik-kontekstu.json]
 * Validates a lesson JSON without touching the database. The optional context file is the
 * output of `student:context`; its knownItems flag words repeated from earlier lessons.
 */
function main() {
  const [file, contextFile] = process.argv.slice(2);
  if (!file) {
    console.error("Usage: npm run check:lesson -- <plik.json> [plik-kontekstu.json]");
    process.exit(1);
  }

  const parsed = lessonImport.safeParse(JSON.parse(readFileSync(file, "utf8")));
  if (!parsed.success) {
    console.error("Plik nie pasuje do schematu lekcji:");
    console.error(parsed.error.issues.map((issue) => `- ${issue.path.join(".")}: ${issue.message}`).join("\n"));
    process.exit(1);
  }

  const knownEn: string[] = contextFile ? JSON.parse(readFileSync(contextFile, "utf8")).knownItems ?? [] : [];
  const { stats, warnings } = checkLesson(parsed.data, knownEn);

  console.log(`Schemat OK: ${parsed.data.lessonDate} „${parsed.data.title}”`);
  console.log(
    `Słówka ${stats.words} · idiomy ${stats.idioms} · czasowniki ${stats.verbs} · do pisowni ${stats.spellingWords}` +
      ` · luki ${stats.gaps} · poprawianie ${stats.fixes} · prawda/fałsz ${stats.statements} · zadania domowe ${stats.tasks}`,
  );
  if (warnings.length === 0) {
    console.log("Brak uwag.");
    return;
  }
  console.log(`Uwagi (${warnings.length}):`);
  for (const warning of warnings) console.log(`- ${warning}`);
}

main();
