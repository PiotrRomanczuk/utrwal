import { config } from "dotenv";

config({ path: ".env.local", quiet: true });

/**
 * Usage: npm run -s social:material > material.json
 * Anonymised raw material for social posts: no names, no dates, no lesson titles, demo excluded.
 */
async function main() {
  const { db, pool } = await import("../src/db/client");
  const { collectMaterial } = await import("../src/features/social/generate/material");
  console.log(JSON.stringify(await collectMaterial(db), null, 2));
  await pool.end();
}

main();
