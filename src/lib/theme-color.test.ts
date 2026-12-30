import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PAGE_COLOR } from "./theme-color";

const theme = readFileSync("src/app/theme.css", "utf8");

/** Mails and generated images cannot read CSS variables and keep their own palettes. */
const OWN_PALETTE = ["src/app/theme.css", "src/lib/theme-color.ts", "src/features/newsletter/email/", "src/features/social/"];
/** Hex or rgb() with numbers, and Tailwind's built-in palette such as bg-red-500. Plain shadows (black with opacity) are fine. */
const FIXED_COLOR = /#[0-9a-f]{6}\b|rgba?\((?!0[ _]0[ _]0)\d|-(?:red|orange|amber|yellow|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|pink|rose|slate|gray|zinc|neutral|stone)-\d{2,3}\b/gi;

describe("theme colours", () => {
  it("the browser bar has the page colour of theme.css", () => {
    expect([...theme.matchAll(/--bg: (#[0-9a-f]{6})/g)].map((match) => match[1])).toEqual([PAGE_COLOR.light, PAGE_COLOR.dark]);
  });

  it("no colour is written outside theme.css", () => {
    const files = readdirSync("src", { recursive: true, encoding: "utf8" })
      .map((file) => join("src", file))
      .filter((file) => /\.(css|tsx?)$/.test(file) && !/\.test\.tsx?$/.test(file) && !OWN_PALETTE.some((path) => file.startsWith(path)));
    const found = files.flatMap((file) => (readFileSync(file, "utf8").match(FIXED_COLOR) ?? []).map((color) => `${file}: ${color}`));
    expect(found).toEqual([]);
  });
});
