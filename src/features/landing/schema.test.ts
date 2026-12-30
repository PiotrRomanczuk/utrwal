import { describe, expect, it } from "vitest";
import { breadcrumbSchema, organizationSchema, personSchema } from "./schema";
import { PUBLIC_PAGES } from "./seo";

describe("structured data", () => {
  it("builds the breadcrumb trail from home to the page", () => {
    expect(breadcrumbSchema(PUBLIC_PAGES.test).itemListElement).toEqual([
      { "@type": "ListItem", position: 1, name: "Strona główna", item: "https://angielskizpiotrem.online" },
      { "@type": "ListItem", position: 2, name: "Test poziomu", item: "https://angielskizpiotrem.online/test-poziomu" },
    ]);
  });

  it("links the organization to its founder", () => {
    expect(organizationSchema().founder).toEqual({ "@id": personSchema()["@id"] });
  });

  it("lists no social profiles while the accounts have no addresses", () => {
    expect(organizationSchema()).not.toHaveProperty("sameAs");
  });
});
