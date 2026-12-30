import { describe, expect, it } from "vitest";
import { canonicalRedirect } from "./canonical-host";

describe("canonicalRedirect", () => {
  it.each(["angielski.romanczuk.online", "lekcje.romanczuk.online", "www.angielskizpiotrem.online"])("moves %s, keeping path and query", (host) => {
    expect(canonicalRedirect(host, "/u/abc123/lekcje", "?lekcja=1")).toBe("https://angielskizpiotrem.online/u/abc123/lekcje?lekcja=1");
  });

  it("leaves the canonical host and local addresses alone", () => {
    expect(canonicalRedirect("angielskizpiotrem.online", "/", "")).toBeNull();
    expect(canonicalRedirect("127.0.0.1:64431", "/", "")).toBeNull();
    expect(canonicalRedirect(null, "/", "")).toBeNull();
  });
});
