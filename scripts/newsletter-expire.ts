import { config } from "dotenv";

config({ path: ".env.local", quiet: true });

/** Usage: npm run newsletter:expire. Deletes addresses left unconfirmed (double opt-in); run daily before events:prune. */
async function main() {
  const { pool } = await import("../src/db/client");
  const { deleteUnconfirmed, CONFIRM_DAYS } = await import("../src/db/queries/subscriber-expiry");
  const removed = await deleteUnconfirmed();
  console.log(`Usunięto niepotwierdzonych adresów starszych niż ${CONFIRM_DAYS} dni: ${removed}`);
  await pool.end();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
