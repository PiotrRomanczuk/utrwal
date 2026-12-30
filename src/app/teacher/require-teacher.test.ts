import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// A layout's redirect() does not stop its page from rendering into the response, so every
// teacher page checks the session itself, before it reads any data.
const TEACHER_DIR = fileURLToPath(new URL(".", import.meta.url));
const PUBLIC_PAGES = new Set(["login/page.tsx"]);

function pages(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return pages(path);
    return entry.name === "page.tsx" ? [path] : [];
  });
}

const FIRST_STATEMENT = /export default async function \w+\([^)]*\)\s*\{\s*await requireTeacher\(\);/;
const teacherPages = pages(TEACHER_DIR)
  .map((path) => relative(TEACHER_DIR, path))
  .filter((path) => !PUBLIC_PAGES.has(path));

describe("teacher pages", () => {
  it("are found", () => {
    expect(teacherPages).toContain("(panel)/lista-mailowa/page.tsx");
    expect(teacherPages.length).toBeGreaterThanOrEqual(12);
  });

  it.each(teacherPages)("%s starts with await requireTeacher()", (path) => {
    const source = readFileSync(join(TEACHER_DIR, path), "utf8");
    expect(source).toMatch(/import \{ requireTeacher \} from "@\/lib\/session";/);
    expect(source).toMatch(FIRST_STATEMENT);
  });
});
