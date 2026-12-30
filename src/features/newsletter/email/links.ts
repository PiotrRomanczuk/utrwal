import { site } from "@/features/landing/site";

/** Per-subscriber links; the token is the subscriber's secret (`subscribers.unsubscribe_token`). */
export function subscriberLinks(base: string, token: string) {
  return {
    confirm: `${base}/potwierdz/${token}`,
    unsubscribe: `${base}/wypisz/${token}`,
    oneClick: `${base}/api/wypisz/${token}`,
  };
}

/**
 * RFC 8058 one-click unsubscribe: Gmail and Apple Mail show their own "Wypisz" button and POST to the URL.
 * The mailto fallback reaches the teacher, who removes the address by hand.
 */
export function listUnsubscribeHeaders(base: string, token: string): Record<string, string> {
  const { oneClick } = subscriberLinks(base, token);
  return {
    "List-Unsubscribe": `<${oneClick}>, <mailto:${site.email}?subject=wypisz>`,
    "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
  };
}
