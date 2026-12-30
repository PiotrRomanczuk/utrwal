import { site } from "@/features/landing/site";

/** Old hostnames, still routed by the tunnel so shared student links and indexed pages keep working. */
const LEGACY_HOSTS = new Set(["angielski.romanczuk.online", "lekcje.romanczuk.online", "www.angielskizpiotrem.online"]);

/** Address on the canonical domain for a request to an old host; null when the host is fine. */
export function canonicalRedirect(host: string | null, pathname: string, search: string): string | null {
  if (!host || !LEGACY_HOSTS.has(host)) return null;
  return `${site.url}${pathname}${search}`;
}
