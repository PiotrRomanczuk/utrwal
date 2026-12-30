type MdNode = { type: string; value?: string; children?: MdNode[]; data?: { hName: string } };

const PATTERN = /==([^=\n]+)==/g;

function splitText(value: string): MdNode[] {
  const parts: MdNode[] = [];
  let lastIndex = 0;
  for (const match of value.matchAll(PATTERN)) {
    if (match.index > lastIndex) parts.push({ type: "text", value: value.slice(lastIndex, match.index) });
    parts.push({ type: "highlight", data: { hName: "mark" }, children: [{ type: "text", value: match[1] }] });
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < value.length) parts.push({ type: "text", value: value.slice(lastIndex) });
  return parts;
}

function transform(node: MdNode): void {
  if (!node.children) return;
  node.children = node.children.flatMap((child) => {
    if (child.type === "text" && child.value?.includes("==")) return splitText(child.value);
    if (child.type !== "inlineCode" && child.type !== "code") transform(child);
    return [child];
  });
}

/** remark plugin: ==phrase== → <mark>phrase</mark>. */
export function remarkHighlight() {
  return (tree: MdNode) => transform(tree);
}
