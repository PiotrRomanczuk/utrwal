import { describe, expect, it } from "vitest";
import { ALLOWED_PRERENDERED, prerenderedRoutes } from "../../scripts/check-dynamic-routes.mjs";

describe("prerenderedRoutes", () => {
  it("lists every prerendered route outside the allowed ones, including pages nobody named", () => {
    const manifest = { routes: { "/": {}, "/lekcje": {}, "/cennik": {}, "/robots.txt": {} } };
    expect(prerenderedRoutes(manifest)).toEqual(["/", "/lekcje", "/cennik"]);
  });

  it("passes when only the allowed routes are prerendered", () => {
    const routes = Object.fromEntries(ALLOWED_PRERENDERED.map((route) => [route, {}]));
    expect(prerenderedRoutes({ routes })).toEqual([]);
    expect(prerenderedRoutes({})).toEqual([]);
  });

  it("allows only error pages and the favicon, manifest, robots and sitemap files", () => {
    expect(ALLOWED_PRERENDERED).toEqual(["/_global-error", "/_not-found", "/favicon.ico", "/manifest.webmanifest", "/robots.txt", "/sitemap.xml"]);
  });
});
