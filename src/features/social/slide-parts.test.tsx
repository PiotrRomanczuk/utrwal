import { describe, expect, it } from "vitest";
import { MarkedText } from "./slide-parts";
import { SLIDE_THEMES } from "./slide-tokens";

function marks(element: ReturnType<typeof MarkedText>): string[] {
  const words = (element.props as { children: Array<{ props: { tw: string; children: string } }> }).children;
  return words.filter((word) => word.props.tw.includes("bg-[")).map((word) => word.props.children);
}

describe("MarkedText highlighter", () => {
  it("marks every word of the phrase, ignoring case and edge punctuation", () => {
    const element = MarkedText({ text: "My uncle is a chef in Gdańsk.", highlight: "chef", colors: SLIDE_THEMES.light, size: 44, leading: 1.5 });
    expect(marks(element)).toEqual(["chef"]);
    const multi = MarkedText({ text: "Szef kuchni to head chef. Szef w pracy to boss.", highlight: "head chef", colors: SLIDE_THEMES.light, size: 44, leading: 1.5 });
    expect(marks(multi)).toEqual(["head", "chef."]);
  });

  it("marks nothing when the phrase is absent or missing", () => {
    expect(marks(MarkedText({ text: "The traffic was bad.", highlight: "horrendous", colors: SLIDE_THEMES.dark, size: 44, leading: 1.5 }))).toEqual([]);
    expect(marks(MarkedText({ text: "The traffic was bad.", colors: SLIDE_THEMES.dark, size: 44, leading: 1.5 }))).toEqual([]);
  });
});
