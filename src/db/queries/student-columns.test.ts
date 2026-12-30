import { readFileSync } from "node:fs";
import { getTableColumns } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { lessons, students } from "@/db/schema";
import { exerciseColumns, itemColumns, lessonColumns, studentColumns, taskColumns } from "./student-columns";

const TEACHER_ONLY = ["teacher_notes_md", "plan_md", "rationale_md", "prep_status", "prep_report", "profile", "access_token", "is_published"];
const TEACHER_ONLY_KEYS = ["teacherNotesMd", "planMd", "rationaleMd", "prepStatus", "prepReport", "profile"];
const columnMaps = { studentColumns, lessonColumns, itemColumns, taskColumns, exerciseColumns };

describe("student-facing columns", () => {
  it("never select a teacher-only column", () => {
    for (const [name, map] of Object.entries(columnMaps)) {
      const selected = Object.values(map).map((column) => column.name);
      expect(selected.filter((column) => TEACHER_ONLY.includes(column)), name).toEqual([]);
    }
  });

  it("guard columns that really exist in the schema", () => {
    // If a teacher-only column is renamed, this list must follow it or the check above means nothing.
    const real = [...Object.values(getTableColumns(students)), ...Object.values(getTableColumns(lessons))].map((column) => column.name);
    for (const name of TEACHER_ONLY) expect(real).toContain(name);
  });

  it("student.ts selects only through the explicit column maps", () => {
    const source = readFileSync("src/db/queries/student.ts", "utf8");
    // A bare select() would return every column, including the teacher-only ones.
    expect(source).not.toMatch(/\.select\(\s*\)/);
    expect(source).not.toMatch(/\.selectDistinct\(\s*\)/);
    expect(source).not.toMatch(/\.returning\(\s*\)/);
    for (const key of TEACHER_ONLY_KEYS) expect(source).not.toMatch(new RegExp(`\\.${key}\\b`));
  });
});
