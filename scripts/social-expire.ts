import { config } from "dotenv";
import { and, eq, isNull, lt, or, sql } from "drizzle-orm";

config({ path: ".env.local", quiet: true });

const DEFAULT_DAYS = 7;

/**
 * Usage: npm run social:expire [-- --days 7]. Run before the daily generator by
 * ops/uwh/lesson-notes-social-generate.service, so unreviewed drafts don't block new ones.
 * Drafts older than --days move to "Odrzucone" with a note; nothing is deleted and approved posts stay.
 * Planned drafts whose slot is still ahead stay.
 */
async function main() {
  const index = process.argv.indexOf("--days");
  const days = Number(index >= 0 ? process.argv[index + 1] : DEFAULT_DAYS);
  if (!Number.isInteger(days) || days < 1) throw new Error(`--days musi być liczbą całkowitą ≥ 1, jest: ${days}`);

  const { db, pool } = await import("../src/db/client");
  const { socialPosts } = await import("../src/db/schema");
  try {
    const expired = await db
      .update(socialPosts)
      .set({ status: "rejected", error: `Wygasł: szkic nie zatwierdzony przez ${days} dni.`, updatedAt: sql`now()` })
      // A planned draft (content plan) waits for its slot, however long ago it was written.
      .where(and(eq(socialPosts.status, "draft"), lt(socialPosts.createdAt, sql`now() - make_interval(days => ${days})`), or(isNull(socialPosts.scheduledAt), lt(socialPosts.scheduledAt, sql`now()`))))
      .returning({ topic: socialPosts.topic });
    console.log(`Wygasłe szkice (starsze niż ${days} dni): ${expired.length}`);
    expired.forEach((post) => console.log(`  „${post.topic}”`));
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
