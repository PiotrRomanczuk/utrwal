import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

config({ path: ".env.local" });

export default defineConfig({
  schema: ["./src/db/schema.ts", "./src/db/schema-matura.ts", "./src/db/schema-levels.ts", "./src/db/schema-vocab.ts", "./src/db/schema-bug-reports.ts", "./src/db/schema-program.ts", "./src/db/schema-subscribers.ts", "./src/db/schema-newsletter.ts", "./src/db/schema-hashtags.ts", "./src/db/schema-stats.ts"],
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
});
