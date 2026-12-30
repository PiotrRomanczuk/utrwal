import { describe, expect, it } from "vitest";
import { PUBLIC_PAGES, publicMetadata } from "./seo";

const pages = Object.values(PUBLIC_PAGES);

describe("public page metadata", () => {
  it.each(pages)("$path fits the length Google shows", (page) => {
    expect(page.title.length).toBeLessThanOrEqual(60);
    expect(page.description.length).toBeLessThanOrEqual(155);
  });

  it("opts each page into indexing with its own canonical address", () => {
    const metadata = publicMetadata(PUBLIC_PAGES.test);
    expect(metadata.robots).toEqual({ index: true, follow: true });
    expect(metadata.alternates?.canonical).toBe("/test-poziomu");
  });

  it("has unique titles and real lastmod dates", () => {
    expect(new Set(pages.map((page) => page.title)).size).toBe(pages.length);
    for (const page of pages) expect(page.updated).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
