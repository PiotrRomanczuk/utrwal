import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as baseSchema from "./schema";
import * as maturaSchema from "./schema-matura";
import * as levelsSchema from "./schema-levels";
import * as vocabSchema from "./schema-vocab";
import * as bugReportsSchema from "./schema-bug-reports";
import * as programSchema from "./schema-program";

const schema = { ...baseSchema, ...maturaSchema, ...levelsSchema, ...vocabSchema, ...bugReportsSchema, ...programSchema };

const globalForDb = globalThis as unknown as { lessonNotesPool?: Pool };

function createPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set");
  }
  return new Pool({ connectionString, max: 5 });
}

// Reuse one pool across hot reloads in dev and across requests on a warm instance.
const pool = globalForDb.lessonNotesPool ?? createPool();
if (process.env.NODE_ENV !== "production") {
  globalForDb.lessonNotesPool = pool;
}

export const db = drizzle(pool, { schema });
export type Db = typeof db;
export { pool };
