import { describe, expect, it } from "vitest";
import { dedupeVocabRows, parseVocabJsonl } from "./vocab-row";

const row = {
  headword: "abandon",
  pos: "verb",
  level: "B1",
  pl: "porzucić, opuścić",
  examples: [{ en: "They had to abandon the game.", pl: "Musieli przerwać mecz." }],
  collocations: ["abandon hope"],
  family: [{ word: "abandoned", pos: "adjective", pl: "porzucony" }],
  source: "cefrj",
  isVerified: true,
};

describe("parseVocabJsonl", () => {
  it("keeps valid rows and reports bad lines by number", () => {
    const content = [JSON.stringify(row), "{oops", JSON.stringify({ ...row, level: "D1" }), ""].join("\n");
    const { rows, errors } = parseVocabJsonl(content);
    expect(rows).toHaveLength(1);
    expect(errors).toEqual([expect.stringMatching(/^linia 2: niepoprawny JSON/), expect.stringMatching(/^linia 3: level/)]);
  });

  it("defaults missing collocations, family and exam count", () => {
    const bare = { ...row, collocations: undefined, family: undefined };
    expect(parseVocabJsonl(JSON.stringify(bare)).rows[0]).toMatchObject({ collocations: [], family: [], examCount: 0 });
  });

  it("rejects an empty Polish meaning", () => {
    expect(parseVocabJsonl(JSON.stringify({ ...row, pl: " " })).errors).toHaveLength(1);
  });
});

describe("dedupeVocabRows", () => {
  it("keeps the last row per headword and part of speech", () => {
    const fixed = { ...row, pl: "porzucić" };
    const noun = { ...row, pos: "noun" };
    const { rows } = parseVocabJsonl([row, noun, fixed].map((r) => JSON.stringify(r)).join("\n"));
    expect(dedupeVocabRows(rows).map((r) => [r.pos, r.pl])).toEqual([
      ["verb", "porzucić"],
      ["noun", "porzucić, opuścić"],
    ]);
  });
});
