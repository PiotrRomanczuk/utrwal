import { readFileSync } from "node:fs";
import path from "node:path";
import { CEFR_LEVELS, type CefrLevel } from "@/features/levels/levels";

/**
 * CEFR word lists from docs/reference/cefr-data (CEFR-J A1–B2 + Octanove C1/C2), shared by the
 * lesson preparer and scripts/batch (same API as scripts/batch/common.ts: loadCefrj, levelMap).
 */
export const CEFR_DATA_DIR = path.join(process.cwd(), "docs/reference/cefr-data");

export const CEFR_ORDER: Record<CefrLevel, number> = { A1: 1, A2: 2, B1: 3, B2: 4, C1: 5, C2: 6 };

export type CefrEntry = { headword: string; pos: string; level: CefrLevel; topics: string[] };

/** Minimal CSV row split that honours double quotes (CEFR-J has commas inside quoted fields). */
export function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let cell = "";
  let quoted = false;
  for (const char of line) {
    if (char === '"') quoted = !quoted;
    else if (char === "," && !quoted) {
      cells.push(cell);
      cell = "";
    } else cell += char;
  }
  cells.push(cell);
  return cells;
}

function isLevel(value: string): value is CefrLevel {
  return (CEFR_LEVELS as readonly string[]).includes(value);
}

/** Rows of a profile CSV (headword,pos,CEFR,…); extra columns are topic tags (Core Inventory, Threshold). */
export function parseProfile(csv: string): CefrEntry[] {
  const [, ...lines] = csv.split(/\r?\n/).filter(Boolean);
  return lines.flatMap((line) => {
    const [headword, pos, level, ...rest] = splitCsvLine(line).map((cell) => cell.trim());
    if (!headword || !isLevel(level)) return [];
    return [{ headword, pos, level, topics: rest.filter(Boolean) }];
  });
}

/** CEFR-J A1–B2 entries in file order (most frequent first within a level). */
export function loadCefrj(dir = CEFR_DATA_DIR): CefrEntry[] {
  return parseProfile(readFileSync(path.join(dir, "cefrj-vocabulary-profile-1.5.csv"), "utf8"));
}

/** CEFR-J plus Octanove C1/C2, the reference set of scripts/cefr-vocab-check.py. */
export function loadAllProfiles(dir = CEFR_DATA_DIR): CefrEntry[] {
  return [...loadCefrj(dir), ...parseProfile(readFileSync(path.join(dir, "octanove-vocabulary-profile-c1c2-1.0.csv"), "utf8"))];
}

/** Internationalisms a Polish learner reads without teaching (`pl-transparent.txt`); counted as A2. */
export function loadTransparent(dir = CEFR_DATA_DIR): string[] {
  try {
    return readFileSync(path.join(dir, "pl-transparent.txt"), "utf8")
      .split(/\r?\n/)
      .map((line) => line.split("#")[0].trim().toLowerCase())
      .filter(Boolean);
  } catch {
    return [];
  }
}

/** Lowest CEFR level per lower-cased word form (headword variants split on "/"). */
export function levelMap(entries: readonly CefrEntry[], transparent: readonly string[] = []): Map<string, CefrLevel> {
  const levels = new Map<string, CefrLevel>();
  const add = (word: string, level: CefrLevel) => {
    const known = levels.get(word);
    if (word && (!known || CEFR_ORDER[level] < CEFR_ORDER[known])) levels.set(word, level);
  };
  for (const entry of entries) {
    for (const head of entry.headword.toLowerCase().split("/")) add(head.trim(), entry.level);
  }
  for (const word of transparent) add(word, "A2");
  return levels;
}

/** Polish theme stems → CEFR-J tag words (the programme names themes in Polish). */
const PL_TOPICS: Array<[string, string[]]> = [
  ["podróż", ["travel", "holiday"]], ["wakacj", ["holiday", "travel"]], ["jedzeni", ["food"]], ["zakup", ["shop"]],
  ["szkoł", ["education"]], ["edukacj", ["education"]], ["prac", ["work"]], ["dom", ["house", "rooms"]],
  ["rodzin", ["family", "relations"]], ["zdrowi", ["health"]], ["sport", ["leisure", "hobbies"]], ["czas woln", ["free time", "leisure", "hobbies"]],
  ["media", ["media", "news"]], ["technolog", ["scientific", "media"]], ["kultur", ["arts", "books", "film"]], ["miast", ["town", "places"]],
  ["pogod", ["weather"]], ["środowisk", ["environment"]], ["ubra", ["clothes"]], ["ludzie", ["personal", "relations"]],
];

/** Topic tags matching a programme theme by shared content words ("Travel and holidays" ~ "Travel"). */
export function themeWords(theme: string): string[] {
  const lower = theme.toLowerCase();
  const own = lower.match(/[a-z]{4,}/g) ?? [];
  const mapped = PL_TOPICS.flatMap(([stem, tags]) => (lower.includes(stem) ? tags : []));
  return [...new Set([...own, ...mapped])];
}

/**
 * Words at exactly `level` for the writer, tagged with the theme when CEFR-J has such tags
 * (Core Inventory / Threshold columns), topped up with the most frequent words of the level.
 */
export function pickCandidates(entries: readonly CefrEntry[], theme: string, level: CefrLevel, n: number, known: readonly string[] = []): CefrEntry[] {
  const knownSet = new Set(known.map((word) => word.toLowerCase().trim()));
  const keys = themeWords(theme);
  const pool = entries.filter((entry) => entry.level === level && !knownSet.has(entry.headword.toLowerCase()) && !entry.headword.includes("/"));
  const isThemed = (entry: CefrEntry) => entry.topics.some((topic) => keys.some((key) => topic.toLowerCase().includes(key)));
  const themed = pool.filter(isThemed);
  const seen = new Set<string>();
  const out: CefrEntry[] = [];
  for (const entry of [...themed, ...pool]) {
    const key = entry.headword.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(entry);
    if (out.length >= n) break;
  }
  return out;
}
