import { describe, expect, it } from "vitest";
import { remarkHighlight } from "./remark-highlight";

describe("remarkHighlight", () => {
  it("turns ==text== into a mark node and keeps the text around it", () => {
    const tree = { type: "root", children: [{ type: "paragraph", children: [{ type: "text", value: "Idiom ==nail it== means success." }] }] };
    remarkHighlight()(tree);
    const paragraph = tree.children[0].children as Array<{ type: string; value?: string; data?: { hName: string } }>;
    expect(paragraph.map((node) => node.type)).toEqual(["text", "highlight", "text"]);
    expect(paragraph[1].data?.hName).toBe("mark");
  });

  it("leaves inline code alone", () => {
    const tree = { type: "root", children: [{ type: "inlineCode", value: "==x==" }] };
    remarkHighlight()(tree);
    expect(tree.children).toHaveLength(1);
  });
});
