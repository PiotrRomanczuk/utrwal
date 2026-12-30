import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";

/** Batch output lives outside git; on uwh it is pointed at ~/data via BATCH_OUT. */
export const OUT_DIR = process.env.BATCH_OUT ?? ".batch-out";

export const CEFR_ORDER: Record<string, number> = { A1: 1, A2: 2, B1: 3, B2: 4, C1: 5, C2: 6 };

export function outPath(name: string): string {
  const file = path.join(OUT_DIR, name);
  mkdirSync(path.dirname(file), { recursive: true });
  return file;
}

/** Reads a JSONL file; a torn last line (killed mid-write) is skipped. */
export function readJsonl<T>(file: string): T[] {
  if (!existsSync(file)) return [];
  return readFileSync(file, "utf8")
    .split("\n")
    .filter(Boolean)
    .flatMap((line) => {
      try {
        return [JSON.parse(line) as T];
      } catch {
        return [];
      }
    });
}

export function appendJsonl(file: string, row: unknown): void {
  appendFileSync(file, `${JSON.stringify(row)}\n`);
}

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

export type CefrEntry = { headword: string; pos: string; level: string };

/** CEFR-J A1–B2 entries in file order (most frequent first within a level). */
export function loadCefrj(): CefrEntry[] {
  const file = "docs/reference/cefr-data/cefrj-vocabulary-profile-1.5.csv";
  const [, ...lines] = readFileSync(file, "utf8").split(/\r?\n/).filter(Boolean);
  return lines.map((line) => {
    const [headword, pos, level] = splitCsvLine(line);
    return { headword: headword.trim(), pos: pos.trim(), level: level.trim() };
  });
}

/** Lowest CEFR level per lower-cased word form (headword variants split on "/"). */
export function levelMap(entries: CefrEntry[]): Map<string, string> {
  const levels = new Map<string, string>();
  for (const entry of entries) {
    for (const head of entry.headword.toLowerCase().split("/")) {
      const word = head.trim();
      const known = levels.get(word);
      if (word && (!known || CEFR_ORDER[entry.level] < CEFR_ORDER[known])) levels.set(word, entry.level);
    }
  }
  return levels;
}

/** Crude lemma guesses for an inflected token, enough to look it up in the level map. */
export function lemmaCandidates(token: string): string[] {
  const t = token.toLowerCase();
  const out = [t];
  if (t.endsWith("ies")) out.push(`${t.slice(0, -3)}y`);
  if (t.endsWith("es")) out.push(t.slice(0, -2));
  if (t.endsWith("s")) out.push(t.slice(0, -1));
  if (t.endsWith("ed")) out.push(t.slice(0, -2), t.slice(0, -1));
  if (t.endsWith("ing")) out.push(t.slice(0, -3), `${t.slice(0, -3)}e`);
  if (t.endsWith("er") || t.endsWith("est")) out.push(t.replace(/(er|est)$/, ""), t.replace(/(r|st)$/, ""));
  if (t.endsWith("'s")) out.push(t.slice(0, -2));
  return out;
}

export function words(text: string): string[] {
  return text.match(/[A-Za-z][A-Za-z'-]*/g) ?? [];
}

export const timestamp = () => new Date().toISOString().slice(0, 19).replace("T", " ");
