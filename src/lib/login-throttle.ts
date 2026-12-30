/**
 * Failed teacher logins per client, kept in memory: the app runs as one process on uwh,
 * so a restart simply clears the counters. A success does not reset them on purpose.
 */
export const MAX_FAILURES = 5;
export const WINDOW_MS = 15 * 60 * 1000;

export type Throttle = {
  isBlocked: (key: string, now?: number) => boolean;
  recordFailure: (key: string, now?: number) => void;
};

export function createThrottle(max = MAX_FAILURES, windowMs = WINDOW_MS): Throttle {
  const failures = new Map<string, number[]>();

  function recent(key: string, now: number): number[] {
    const kept = (failures.get(key) ?? []).filter((at) => now - at < windowMs);
    if (kept.length === 0) failures.delete(key);
    else failures.set(key, kept);
    return kept;
  }

  return {
    isBlocked: (key, now = Date.now()) => recent(key, now).length >= max,
    recordFailure: (key, now = Date.now()) => {
      failures.set(key, [...recent(key, now), now]);
    },
  };
}

/** Client address behind the Cloudflare tunnel; falls back to the proxy chain, then one shared bucket. */
export function clientKey(headers: Headers): string {
  const cf = headers.get("cf-connecting-ip");
  if (cf) return cf;
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || "unknown";
}
