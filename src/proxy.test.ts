import { SignJWT, UnsecuredJWT } from "jose";
import { NextRequest } from "next/server";
import { unstable_doesMiddlewareMatch as doesMatch } from "next/experimental/testing/server";
import { beforeAll, describe, expect, it } from "vitest";
import { signSessionToken } from "@/lib/session-token";
import { config, proxy } from "./proxy";

const SECRET = "proxy-test-secret-0123456789abcdef";
const HOUR = 60 * 60 * 1000;

function get(path: string, cookie?: string, host = "localhost:3100") {
  const headers = new Headers({ host });
  if (cookie !== undefined) headers.set("cookie", `ln_session=${cookie}`);
  return proxy(new NextRequest(`http://${host}${path}`, { headers }));
}

function signed(claims: Record<string, unknown>, { secret = SECRET, expiresAt = new Date(Date.now() + HOUR) } = {}) {
  return new SignJWT(claims)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiresAt)
    .sign(new TextEncoder().encode(secret));
}

function redirectedTo(response: Response): string | null {
  return response.headers.get("location");
}

beforeAll(() => {
  process.env.SESSION_SECRET = SECRET;
});

describe("proxy: teacher pages", () => {
  it("sends a request without the cookie to the login page", async () => {
    const response = await get("/teacher/lista-mailowa");
    expect(response.status).toBe(307);
    expect(redirectedTo(response)).toBe("http://localhost:3100/teacher/login");
  });

  it.each([
    ["any value", () => Promise.resolve("x")],
    ["another secret", () => signed({ role: "teacher" }, { secret: "some-other-secret-0123456789abcdef" })],
    ["expired", () => signed({ role: "teacher" }, { expiresAt: new Date(Date.now() - HOUR) })],
    ["alg none", () => Promise.resolve(new UnsecuredJWT({ role: "teacher" }).setExpirationTime("1h").encode())],
    ["not a teacher", () => signed({ role: "student" })],
  ])("sends a cookie with a bad session (%s) to the login page with an empty body", async (_, token) => {
    for (const path of ["/teacher", "/teacher/lista-mailowa", "/teacher/students/00000000-0000-4000-8000-000000000000"]) {
      const response = await get(path, await token());
      expect(response.status).toBe(307);
      expect(redirectedTo(response)).toBe("http://localhost:3100/teacher/login");
      expect(await response.text()).toBe("");
    }
  });

  it("lets a valid session through", async () => {
    const response = await get("/teacher/lista-mailowa", await signSessionToken(new Date(Date.now() + HOUR)));
    expect(response.status).toBe(200);
    expect(redirectedTo(response)).toBeNull();
    expect(response.headers.get("x-middleware-next")).toBe("1");
  });

  it("always lets the login page through", async () => {
    for (const cookie of [undefined, "x"]) {
      const response = await get("/teacher/login", cookie);
      expect(redirectedTo(response)).toBeNull();
    }
  });

  it("leaves pages outside the panel alone", async () => {
    const response = await get("/u/demo", "x");
    expect(redirectedTo(response)).toBeNull();
  });
});

describe("proxy: security headers", () => {
  it("also sets the report-only policy on a response rejected by the session check", async () => {
    const response = await get("/teacher/lista-mailowa", "x");
    expect(response.status).toBe(307);
    expect(response.headers.get("Content-Security-Policy-Report-Only")).toContain("'nonce-");
  });

  it("leaves the enforced policy to next.config.ts, so Next still finds the nonce", async () => {
    // Next copies proxy response headers onto the request; a Content-Security-Policy here would hide the nonce.
    const page = await get("/");
    expect(page.headers.get("Content-Security-Policy")).toBeNull();
    expect(page.headers.get("x-middleware-request-content-security-policy-report-only")).toContain("'nonce-");
    expect((await get("/teacher/lista-mailowa", "x")).headers.get("Content-Security-Policy")).toBeNull();
  });

  it("hands the nonce of the policy to the page as the x-nonce request header", async () => {
    // The root layout reads it for scripts injected in the browser, which Next does not give a nonce.
    const page = await get("/");
    const nonce = /'nonce-([^']+)'/.exec(page.headers.get("Content-Security-Policy-Report-Only") ?? "")?.[1];
    expect(nonce).toBeTruthy();
    expect(page.headers.get("x-middleware-request-x-nonce")).toBe(nonce);
    expect((await get("/")).headers.get("x-middleware-request-x-nonce")).not.toBe(nonce);
  });
});

describe("proxy: client CSP headers", () => {
  it("does not let a Content-Security-Policy sent by the client replace the nonce of the proxy", async () => {
    const headers = new Headers({
      host: "localhost:3100",
      "content-security-policy": "script-src 'nonce-x'",
      "content-security-policy-report-only": "script-src 'nonce-x'",
    });
    const page = await proxy(new NextRequest("http://localhost:3100/", { headers }));
    const nonce = /'nonce-([^']+)'/.exec(page.headers.get("Content-Security-Policy-Report-Only") ?? "")?.[1];
    expect(nonce).toBeTruthy();
    expect(nonce).not.toBe("x");
    expect(page.headers.get("x-middleware-request-x-nonce")).toBe(nonce);
    expect(page.headers.get("x-middleware-request-content-security-policy-report-only")).toContain(`'nonce-${nonce}'`);
    expect(page.headers.get("x-middleware-request-content-security-policy-report-only")).not.toContain("nonce-x'");
    expect(page.headers.get("x-middleware-request-content-security-policy")).toBeNull();
  });
});

describe("proxy: old hosts", () => {
  it("moves a request to the canonical domain with 308, keeping path and query", async () => {
    const response = await get("/u/abc123/lekcje?lekcja=1", undefined, "angielski.romanczuk.online");
    expect(response.status).toBe(308);
    expect(redirectedTo(response)).toBe("https://angielskizpiotrem.online/u/abc123/lekcje?lekcja=1");
  });
});

describe("proxy: matcher", () => {
  const runs = (url: string) => doesMatch({ config, url });

  it.each(["/", "/teacher", "/teacher/lista-mailowa", "/u/abc123/lekcje", "/cennik"])("runs for the page %s", (url) => {
    expect(runs(url)).toBe(true);
  });

  // U16: with the proxy in front, Next buffers the whole body (up to 10 MB) before the route runs, so a stranger
  // would get the 404 only after the upload. Every route under api/ checks its own session or token.
  it.each(["/api/live/abc", "/api/live/demo", "/api/live-watch/1", "/api/bug-reports", "/api/bug-reports/1/2", "/api/wypisz/x", "/api/subscribers.csv"])(
    "skips the route %s",
    (url) => {
      expect(runs(url)).toBe(false);
    },
  );

  it("still skips the static assets", () => {
    expect(runs("/_next/static/chunks/a.js")).toBe(false);
    expect(runs("/favicon.ico")).toBe(false);
  });
});
