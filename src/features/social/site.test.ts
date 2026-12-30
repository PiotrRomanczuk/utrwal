import { describe, expect, it } from "vitest";
import { promptRules } from "./generate/prompt";
import { ctaBadge, footerLabel, HANDLE, parseShowSite, SITE_HOST } from "./site";

describe("site switch", () => {
  it("is off unless SHOW_SITE says yes", () => {
    expect(parseShowSite(undefined)).toBe(false);
    expect(parseShowSite("")).toBe(false);
    expect(parseShowSite("0")).toBe(false);
    expect(parseShowSite("1")).toBe(true);
    expect(parseShowSite(" true ")).toBe(true);
  });

  it("shows the handle instead of the address in the slide footer while off", () => {
    expect(footerLabel(false)).toBe(HANDLE);
    expect(footerLabel(true)).toBe(SITE_HOST);
  });

  it("drops the site from the cta badge while off and keeps today's badge when on", () => {
    expect(ctaBadge(undefined, true)).toBe(`Zagraj w czasowniki nieregularne: ${SITE_HOST}`);
    expect(ctaBadge(undefined, false)).toBe(HANDLE);
    expect(ctaBadge(`${SITE_HOST}/test-poziomu`, false)).toBe(HANDLE);
    expect(ctaBadge(`${SITE_HOST}/test-poziomu`, true)).toBe(`${SITE_HOST}/test-poziomu`);
    expect(ctaBadge("Zapisz na później", false)).toBe("Zapisz na później");
  });

  it("tells the generator not to point at links while off", () => {
    expect(promptRules(false)).toMatch(/link w bio/);
    expect(promptRules(true)).not.toMatch(/link w bio/);
  });
});
