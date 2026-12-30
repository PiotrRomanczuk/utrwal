const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_IDS = 20;

/** `?tylko=<id>,<id>` narrows a round to the questions answered wrong last time. Invalid ids are dropped. */
export function parseOnlyIds(raw: string | string[] | undefined): Set<string> | undefined {
  if (typeof raw !== "string") return undefined;
  const ids = raw.split(",").filter((id) => UUID.test(id)).slice(0, MAX_IDS);
  return ids.length ? new Set(ids) : undefined;
}

/**
 * "Powtórz błędne" opens only this long after the mistake, so the retry tests what is remembered
 * after some forgetting, not short-term memory (FB-7). By then the item is in the daily review too.
 */
export const RETRY_LOCK_HOURS = 20;

export function isRetryAllowed(lastMissedAt: Date | undefined, now: Date): boolean {
  if (!lastMissedAt) return true;
  return now.getTime() - lastMissedAt.getTime() >= RETRY_LOCK_HOURS * 60 * 60 * 1000;
}

/** Drops the ids still locked after a recent mistake; undefined when nothing is left to replay. */
export function unlockedIds(ids: ReadonlySet<string>, lastMissedAt: ReadonlyMap<string, Date>, now: Date): Set<string> | undefined {
  const allowed = [...ids].filter((id) => isRetryAllowed(lastMissedAt.get(id), now));
  return allowed.length ? new Set(allowed) : undefined;
}

export function withOnlyIds(href: string, ids: readonly string[]): string {
  const unique = [...new Set(ids)].slice(0, MAX_IDS);
  return `${href}${href.includes("?") ? "&" : "?"}tylko=${unique.join(",")}`;
}
