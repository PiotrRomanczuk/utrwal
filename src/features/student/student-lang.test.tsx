// @vitest-environment happy-dom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PhraseList, VerbTable } from "./lesson-sections";
import { VocabTable } from "./vocab-table";

vi.mock("@/features/events/actions", () => ({ trackStudentEvent: vi.fn(() => Promise.resolve()) }));

afterEach(cleanup);

const langOf = (text: string) => screen.getByText(text).closest("[lang]")?.getAttribute("lang");

describe("English content of the student pages", () => {
  it("vocab table: the English column is lang=en, the Polish one is not", () => {
    render(<VocabTable words={[{ id: "1", en: "borrow", pl: "pożyczyć", ipa: null }]} />);
    expect(langOf("borrow")).toBe("en");
    expect(screen.getByText("pokaż").closest("[lang]")).toBeNull();
  });

  it("phrases: the idiom and its example are lang=en", () => {
    render(<PhraseList phrases={[{ id: "1", en: "show up", pl: "pojawić się", example: "He did not show up." }]} />);
    expect(langOf("show up")).toBe("en");
    expect(langOf("He did not show up.")).toBe("en");
    expect(screen.getByText("pojawić się").closest("[lang]")).toBeNull();
  });

  it("irregular verbs: all three forms are lang=en", () => {
    render(<VerbTable verbs={[{ id: "1", en: "go", pl: "iść", past: "went", pastParticiple: "gone" }]} />);
    for (const form of ["go", "went", "gone"]) expect(langOf(form)).toBe("en");
  });
});
