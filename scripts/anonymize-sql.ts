import { readFileSync } from "node:fs";
import { buildAnonymizeSql } from "../src/db/anonymize/build-sql";

/** Prints ops/local/anonymize.sql: `npm run -s anonymize:sql > ops/local/anonymize.sql`. */
process.stdout.write(buildAnonymizeSql(readFileSync("ops/local/anonymize-verify.sql", "utf8")));
