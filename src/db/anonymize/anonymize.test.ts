import { readFileSync } from "node:fs";
import { is } from "drizzle-orm";
import { getTableConfig, PgTable } from "drizzle-orm/pg-core";
import { describe, expect, it } from "vitest";
import * as bugReports from "../schema-bug-reports";
import * as hashtags from "../schema-hashtags";
import * as levels from "../schema-levels";
import * as matura from "../schema-matura";
import * as newsletter from "../schema-newsletter";
import * as program from "../schema-program";
import * as base from "../schema";
import * as stats from "../schema-stats";
import * as subscribers from "../schema-subscribers";
import * as vocab from "../schema-vocab";
import { buildAnonymizeSql } from "./build-sql";
import { allRules } from "./rules";

const modules = [base, matura, levels, vocab, bugReports, program, subscribers, newsletter, hashtags, stats];

/** table → column names of every Drizzle table the app defines. */
function schemaColumns(): Record<string, string[]> {
  const tables = modules.flatMap((module) => Object.values(module)).filter((value): value is PgTable => is(value, PgTable));
  return Object.fromEntries(tables.map((table) => {
    const config = getTableConfig(table);
    return [config.name, config.columns.map((column) => column.name)];
  }));
}

describe("prod-to-local anonymisation rules", () => {
  const schema = schemaColumns();
  const rules = allRules();

  it("reads the whole schema", () => {
    expect(Object.keys(schema)).toEqual(expect.arrayContaining(["students", "lessons", "bug_report_images", "subscribers"]));
  });

  it("classifies every column of every table (a new column fails here until it has a rule)", () => {
    const missing: string[] = [];
    for (const [table, columns] of Object.entries(schema)) {
      const rule = rules[table];
      if (rule === "delete") continue;
      if (!rule) missing.push(`${table}.*`);
      else for (const column of columns) if (!(column in rule)) missing.push(`${table}.${column}`);
    }
    expect(missing).toEqual([]);
  });

  it("lists no table or column the schema no longer has", () => {
    const stale: string[] = [];
    for (const [table, rule] of Object.entries(rules)) {
      if (!schema[table]) stale.push(`${table}.*`);
      else if (rule !== "delete") for (const column of Object.keys(rule)) if (!schema[table].includes(column)) stale.push(`${table}.${column}`);
    }
    expect(stale).toEqual([]);
  });

  it("wipes the personal columns of a student's data", () => {
    const students = rules.students;
    expect(students).toMatchObject({ first_name: "pseudonym", profile: "null", has_dyslexia: "false", access_token: "token" });
    expect(rules).toMatchObject({ bug_report_images: "delete", subscribers: "delete" });
    expect(rules.lessons).toMatchObject({ teacher_notes_md: "empty" });
    expect(rules.tasks).toMatchObject({ answer_text: "null" });
    expect(rules.attempts).toMatchObject({ answer: "null" });
  });

  it("keeps ops/local/anonymize.sql in step with the rules (run `npm run -s anonymize:sql > ops/local/anonymize.sql`)", () => {
    const verify = readFileSync("ops/local/anonymize-verify.sql", "utf8");
    expect(readFileSync("ops/local/anonymize.sql", "utf8")).toBe(buildAnonymizeSql(verify));
  });

  it("runs in one transaction and ends with the final check", () => {
    const sql = readFileSync("ops/local/anonymize.sql", "utf8");
    expect(sql).toMatch(/^begin;$/m);
    expect(sql.trimEnd().endsWith("commit;")).toBe(true);
    expect(sql.indexOf("raise exception 'anonymize: final check failed")).toBeGreaterThan(sql.indexOf('update "students"'));
  });

  it("matches inflected first names: stems, case endings and the 3-character floor (review-ln-stos-r1 U1a)", () => {
    const sql = readFileSync("ops/local/anonymize.sql", "utf8");
    // stem1 = without the final vowel (Gosia → Gosi), stem2 = without the movable "e" (Marek → Mark)
    expect(sql).toContain("regexp_replace(old, '[aeiouyąę]$', '', 'i')");
    expect(sql).toContain("regexp_replace(old, 'e([^aeiouyąę])$', '\\1', 'i')");
    expect(sql).toContain("(?:owi|iem|ie|em|ów|om|a|i|y|ę|ą|o|u|e)?");
    expect(sql).toContain("where length(b) >= 3;");
    expect(sql).toContain("pg_temp.name_pattern(first_name) as pat");
    expect(sql).toContain("regexp_replace(t, r.pat, r.new, 'gi')");
  });

  it("scrubs the options of a choice exercise, so options stay consistent with the scrubbed answers", () => {
    expect(rules.exercises).toMatchObject({ answers: "scrubArray", options: "scrubArray" });
  });

  it("final check covers every scrub / scrubArray column of the rules", () => {
    const verify = readFileSync("ops/local/anonymize-verify.sql", "utf8");
    const uncovered: string[] = [];
    for (const [table, rule] of Object.entries(rules)) {
      if (rule === "delete") continue;
      for (const [column, action] of Object.entries(rule)) {
        const call = action === "scrub" ? `pg_temp.scrub(${column})` : action === "scrubArray" ? `pg_temp.scrub_array(${column})` : null;
        if (call && !verify.includes(`${column} is distinct from ${call}`)) uncovered.push(`${table}.${column}`);
      }
    }
    expect(uncovered).toEqual([]);
  });
});
