import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { canonicalRedirect } from "@/lib/canonical-host";
import { buildCspReportOnly, newNonce } from "@/lib/csp";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/session-token";

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const canonical = canonicalRedirect(request.headers.get("host"), pathname, search);
  if (canonical) return NextResponse.redirect(canonical, 308);

  // not-found pages get no params, so they read the requested path from this header.
  const requestHeaders = new Headers(request.headers);
  // Next takes the nonce from the request's CSP header, so a policy sent by the client must not get through:
  // the proxy is the only source of the nonce.
  requestHeaders.delete("content-security-policy");
  requestHeaders.delete("content-security-policy-report-only");
  requestHeaders.set("x-pathname", pathname);
  // Next reads the nonce from the request's CSP header, Content-Security-Policy before -Report-Only, and it
  // copies every header of this response onto the request as well. So the enforced FRAME_HEADERS go out from
  // next.config.ts: set here, their frame-ancestors-only policy would win and the inline scripts lose the nonce.
  const nonce = newNonce();
  const reportOnly = buildCspReportOnly(nonce, process.env.NODE_ENV === "development");
  requestHeaders.set("Content-Security-Policy-Report-Only", reportOnly);
  // Scripts that the browser injects after hydration (analytics, after consent) get no nonce from Next, so the
  // root layout reads this one and hands it down as a prop.
  requestHeaders.set("x-nonce", nonce);
  const withSecurity = (response: NextResponse) => {
    response.headers.set("Content-Security-Policy-Report-Only", reportOnly);
    return response;
  };
  const next = () => withSecurity(NextResponse.next({ request: { headers: requestHeaders } }));

  if (!pathname.startsWith("/teacher") || pathname === "/teacher/login") return next();
  // A redirect from here has an empty body. Without a verified signature the panel would still
  // render into the 307, because the layout's redirect() does not stop the page. Pages and
  // Server Actions call requireTeacher() as well.
  if (!(await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value))) {
    return withSecurity(NextResponse.redirect(new URL("/teacher/login", request.url)));
  }
  return next();
}

export const config = {
  // No api/ (U16): with the proxy in front Next buffers the whole body, up to 10 MB, before the route runs, so a stranger
  // gets the 404 only after the upload. Every route there checks its own session or token first
  // (enforced by src/app/api/api-guard.test.ts).
  matcher: "/((?!_next/static|_next/image|favicon.ico|api/).*)",
};
