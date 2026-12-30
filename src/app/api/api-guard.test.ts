import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// The proxy does not cover api/ (src/proxy.ts matcher, U16), so every route here must check access itself,
// and it should do so before it reads the body. This test fails the build for a route that never calls a guard.
const API_DIR = dirname(fileURLToPath(import.meta.url));

// Calls that stand for an access check: teacher session, student token, bug-report reporter (student token or teacher).
const GUARDS = ["verifySessionToken", "getStudentByToken", "resolveReporter"];
// This is a text heuristic: it looks for a guard call anywhere in the route file (comments stripped). It does not
// check that the call comes before the body is read, nor that its result is used. Those stay a review matter.

// Routes that are public on purpose. Key = path relative to src/app/api, value = why.
const PUBLIC_ROUTES: Record<string, string> = {
  "wypisz/[token]/route.ts":
    "one-click unsubscribe from the mail client (RFC 8058); the uuid is the credential, always 200, body not read",
};

function routeFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return routeFiles(path);
    return /^route\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

function withoutComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
}

const routes = routeFiles(API_DIR).map((file) => ({
  path: relative(API_DIR, file).split(sep).join("/"),
  source: withoutComments(readFileSync(file, "utf8")),
}));

describe("api routes check access themselves", () => {
  it("finds the routes", () => {
    expect(routes.length).toBeGreaterThan(0);
  });

  for (const { path, source } of routes) {
    if (path in PUBLIC_ROUTES) continue;
    it(`src/app/api/${path} calls an access check`, () => {
      const isGuarded = GUARDS.some((guard) => new RegExp(`\\b${guard}\\(`).test(source));
      expect(
        isGuarded,
        `src/app/api/${path} does not check access. The proxy skips api/, so call one of ${GUARDS.join(", ")} ` +
          `before reading the body, or add the route to PUBLIC_ROUTES in src/app/api/api-guard.test.ts with the reason it is public.`,
      ).toBe(true);
    });
  }

  it("has no dead entries on the public list", () => {
    const existing = routes.map((route) => route.path);
    for (const path of Object.keys(PUBLIC_ROUTES)) {
      expect(existing, `PUBLIC_ROUTES lists ${path}, but no such route exists; remove the entry`).toContain(path);
    }
  });
});
