import type { NextConfig } from "next";
import { FRAME_HEADERS } from "./src/lib/csp";

/** Pages with a secret in the address: never pass it on, not even to the site's own public pages (GA4 reads the referrer). */
const SECRET_PATHS = ["/u/:path*", "/potwierdz/:path*", "/wypisz/:path*"];

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Not from the proxy: Next would copy them onto the request and lose the script nonce (src/proxy.ts).
          ...Object.entries(FRAME_HEADERS).map(([key, value]) => ({ key, value })),
        ],
      },
      ...SECRET_PATHS.map((source) => ({ source, headers: [{ key: "Referrer-Policy", value: "no-referrer" }] })),
    ];
  },
};

export default nextConfig;
