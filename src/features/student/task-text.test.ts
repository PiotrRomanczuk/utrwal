import { describe, expect, it } from "vitest";
import { splitLinks } from "./task-text";

describe("splitLinks", () => {
  it("returns plain text untouched", () => {
    expect(splitLinks("Przeczytaj rozdział 3")).toEqual([{ kind: "text", value: "Przeczytaj rozdział 3" }]);
  });

  it("turns a URL into a hostname-labelled link and keeps the rest", () => {
    expect(splitLinks("Uzupełnij arkusz https://docs.google.com/spreadsheets/d/abc/edit, zakładka Type 1")).toEqual([
      { kind: "text", value: "Uzupełnij arkusz " },
      { kind: "link", href: "https://docs.google.com/spreadsheets/d/abc/edit", label: "docs.google.com" },
      { kind: "text", value: ", zakładka Type 1" },
    ]);
  });

  it("drops www and trailing sentence punctuation", () => {
    expect(splitLinks("Zobacz https://www.bbc.com/news.")).toEqual([
      { kind: "text", value: "Zobacz " },
      { kind: "link", href: "https://www.bbc.com/news", label: "bbc.com" },
      { kind: "text", value: "." },
    ]);
  });
});
