import { readFileSync } from "node:fs";
import { config } from "dotenv";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { contentFile } from "../src/lib/content-file";

config({ path: ".env.local" });

/** Upserts the matura book (units) and the CKE item bank. Ids are stable, so attempts survive re-seeding. */
async function main() {
  const { db, pool } = await import("../src/db/client");
  const { maturaItems, maturaUnits } = await import("../src/db/schema-matura");
  const { bankItemId, bankItemSchema, unitSchema } = await import("../src/features/matura/bank-schema");

  const units = z.array(unitSchema).parse(JSON.parse(readFileSync(contentFile("matura/units.json"), "utf8")));
  const bank = z.array(bankItemSchema).parse(JSON.parse(readFileSync(contentFile("matura/bank.json"), "utf8")));
  const unitIds = new Set(units.map((unit) => unit.id));
  const unknown = bank.filter((item) => !unitIds.has(item.unitId));
  if (unknown.length) throw new Error(`Unknown unit in bank: ${unknown.map((item) => `${item.sheet} ${item.number}`).join(", ")}`);

  for (const [position, unit] of units.entries()) {
    await db
      .insert(maturaUnits)
      .values({ ...unit, position })
      .onConflictDoUpdate({ target: maturaUnits.id, set: { ...unit, position } });
  }
  for (const [position, item] of bank.entries()) {
    const row = { ...item, position };
    await db
      .insert(maturaItems)
      .values({ id: bankItemId(item), ...row })
      .onConflictDoUpdate({ target: maturaItems.id, set: row });
  }

  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(maturaItems);
  console.log(`Matura: ${units.length} units, ${bank.length} items seeded (${count} in the bank).`);
  await pool.end();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
