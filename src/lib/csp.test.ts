import { describe, expect, it } from "vitest";
import { buildCspReportOnly, FRAME_HEADERS, newNonce } from "./csp";

describe("buildCspReportOnly", () => {
  const policy = buildCspReportOnly("abc123", false);
  const directive = (name: string) => policy.split("; ").find((part) => part.startsWith(`${name} `)) ?? "";

  it("carries the nonce and the allowed script hosts, without eval or inline", () => {
    const script = directive("script-src");
    expect(script).toContain("'nonce-abc123'");
    for (const host of ["https://www.googletagmanager.com", "https://*.clarity.ms", "https://c.bing.com", "https://static.cloudflareinsights.com"]) {
      expect(script).toContain(host);
    }
    expect(script).not.toContain("'unsafe-eval'");
    expect(script).not.toContain("'unsafe-inline'");
    expect(script).not.toContain("'strict-dynamic'");
  });

  it("allows eval only in dev", () => {
    expect(directive("script-src")).not.toContain("unsafe-eval");
    expect(buildCspReportOnly("n", true)).toContain("'unsafe-eval'");
  });

  it("lists the tracker hosts for data collection", () => {
    const connect = directive("connect-src");
    for (const host of ["https://*.google-analytics.com", "https://*.analytics.google.com", "https://*.clarity.ms", "https://c.bing.com", "https://cloudflareinsights.com"]) {
      expect(connect).toContain(host);
    }
  });

  it("locks down frames, plugins, base and forms", () => {
    expect(directive("frame-src")).toBe("frame-src 'none'");
    expect(directive("object-src")).toBe("object-src 'none'");
    expect(directive("base-uri")).toBe("base-uri 'self'");
    expect(directive("form-action")).toBe("form-action 'self'");
    expect(directive("frame-ancestors")).toBe("frame-ancestors 'none'");
    expect(policy).not.toContain("upgrade-insecure-requests");
  });
});

describe("newNonce", () => {
  it("is base64 and different every time", () => {
    const a = newNonce();
    expect(a).toMatch(/^[A-Za-z0-9+/=]+$/);
    expect(newNonce()).not.toBe(a);
  });
});

describe("FRAME_HEADERS", () => {
  it("denies framing in both the legacy and the CSP form", () => {
    expect(FRAME_HEADERS["X-Frame-Options"]).toBe("DENY");
    expect(FRAME_HEADERS["Content-Security-Policy"]).toBe("frame-ancestors 'none'");
  });
});
