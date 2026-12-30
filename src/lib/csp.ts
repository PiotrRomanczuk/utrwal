const GOOGLE_HOSTS = "https://*.google-analytics.com https://*.googletagmanager.com";
const CLARITY_HOSTS = "https://*.clarity.ms https://c.bing.com";

/** Full policy, delivered as Report-Only until the violations seen in real browsers are gone. */
export function buildCspReportOnly(nonce: string, isDev: boolean): string {
  const devEval = isDev ? " 'unsafe-eval'" : "";
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}'${devEval} https://www.googletagmanager.com ${CLARITY_HOSTS} https://static.cloudflareinsights.com`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: ${GOOGLE_HOSTS} ${CLARITY_HOSTS}`,
    "font-src 'self' data:",
    `connect-src 'self' ${GOOGLE_HOSTS} https://*.analytics.google.com ${CLARITY_HOSTS} https://cloudflareinsights.com`,
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    "frame-src 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}

export function newNonce(): string {
  return btoa(crypto.randomUUID());
}

/** Enforced anti-framing pair; sent from next.config.ts headers(), never from the proxy (see src/proxy.ts). */
export const FRAME_HEADERS: Record<string, string> = {
  "X-Frame-Options": "DENY",
  "Content-Security-Policy": "frame-ancestors 'none'",
};
