import { config } from "dotenv";
import { lt, sql } from "drizzle-orm";

config({ path: ".env.local", quiet: true });

const RETENTION_MONTHS = 12;

/** Usage: npm run events:prune. Run daily by ops/uwh/lesson-notes-prune.timer. */
async function main() {
  const { db, pool } = await import("../src/db/client");
  const { events } = await import("../src/db/schema");
  const removed = await db
    .delete(events)
    .where(lt(events.occurredAt, sql`now() - make_interval(months => ${RETENTION_MONTHS})`))
    .returning({ id: events.id });
  console.log(`Usunięto zdarzeń starszych niż ${RETENTION_MONTHS} mies.: ${removed.length}`);
  await pool.end();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
