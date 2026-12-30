import { describe, expect, it } from "vitest";
import { nextAttribution, parseAttribution, sanitizeAttribution } from "./attribution";

const SITE = "https://angielskizpiotrem.online";

describe("parseAttribution", () => {
  it("reads campaign tags and the landing page", () => {
    const { attribution, isCampaign } = parseAttribution(new URL(`${SITE}/test-poziomu?utm_source=instagram&utm_medium=bio`), "");
    expect(isCampaign).toBe(true);
    expect(attribution).toEqual({ utm_source: "instagram", utm_medium: "bio", landing: "/test-poziomu" });
  });

  it("keeps only an external referrer, as a host", () => {
    expect(parseAttribution(new URL(`${SITE}/`), "https://www.google.com/search?q=x").attribution.referrer).toBe("google.com");
    expect(parseAttribution(new URL(`${SITE}/`), `${SITE}/lekcje`).attribution.referrer).toBeUndefined();
  });
});

describe("nextAttribution", () => {
  const stored = { utm_source: "instagram" };

  it("keeps the first source on plain page views", () => {
    expect(nextAttribution(stored, parseAttribution(new URL(`${SITE}/lekcje`), ""))).toEqual(stored);
  });

  it("lets a new campaign replace it", () => {
    expect(nextAttribution(stored, parseAttribution(new URL(`${SITE}/?utm_source=tiktok`), "")).utm_source).toBe("tiktok");
  });
});

describe("sanitizeAttribution", () => {
  it("drops unknown keys and non-strings and cuts long values", () => {
    expect(sanitizeAttribution({ utm_source: "x".repeat(200), token: "secret", landing: 5 })).toEqual({ utm_source: "x".repeat(120) });
  });
});
