import { readFileSync } from "node:fs";
import { config } from "dotenv";

config({ path: ".env.local", quiet: true });

/**
 * Usage: npm run vocab:import -- <vocab.jsonl> [--dry-run]
 * Upserts dictionary rows into vocab_entries by headword + part of speech; nothing is deleted, so re-running
 * with a newer file (more entries verified) only updates. Bad lines are listed and skipped.
 */
const BATCH = 500;

async function main() {
  const [file, flag] = process.argv.slice(2);
  if (!file) {
    console.error("Usage: npm run vocab:import -- <plik.jsonl> [--dry-run]");
    process.exit(1);
  }
  const { dedupeVocabRows, parseVocabJsonl } = await import("../src/features/vocab/vocab-row");
  const { rows, errors } = parseVocabJsonl(readFileSync(file, "utf8"));
  const unique = dedupeVocabRows(rows);
  for (const error of errors.slice(0, 20)) console.log(`pominięte: ${error}`);
  const verified = unique.filter((row) => row.isVerified).length;
  console.log(`Haseł: ${unique.length} (sprawdzone: ${verified}, szkice: ${unique.length - verified}), błędnych linii: ${errors.length}`);
  if (flag === "--dry-run") return;

  const { sql } = await import("drizzle-orm");
  const { db, pool } = await import("../src/db/client");
  const { vocabEntries } = await import("../src/db/schema-vocab");
  for (let start = 0; start < unique.length; start += BATCH) {
    await db
      .insert(vocabEntries)
      .values(unique.slice(start, start + BATCH))
      .onConflictDoUpdate({
        target: [vocabEntries.headword, vocabEntries.pos],
        set: {
          level: sql`excluded.level`,
          pl: sql`excluded.pl`,
          examples: sql`excluded.examples`,
          collocations: sql`excluded.collocations`,
          family: sql`excluded.family`,
          source: sql`excluded.source`,
          examCount: sql`excluded.exam_count`,
          isVerified: sql`excluded.is_verified`,
          updatedAt: sql`now()`,
        },
      });
  }
  const [{ total }] = await db.select({ total: sql<number>`count(*)::int` }).from(vocabEntries);
  console.log(`Zapisane. W tabeli vocab_entries jest ${total} haseł.`);
  await pool.end();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
