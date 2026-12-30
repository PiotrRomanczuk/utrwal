/**
 * Where a visit came from: campaign tags and the external referrer host, kept in sessionStorage for the visit.
 * It leaves the page only as parameters of GA4 events, so only after consent.
 */
const CAMPAIGN_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"] as const;
const KEYS = [...CAMPAIGN_KEYS, "landing", "referrer"] as const;

export type Attribution = Partial<Record<(typeof KEYS)[number], string>>;

const STORAGE_KEY = "visit-source";
const MAX_LENGTH = 120;

const clean = (value: string | null | undefined) => value?.trim().slice(0, MAX_LENGTH) || undefined;

function externalHost(referrer: string, ownHost: string): string | undefined {
  try {
    const host = new URL(referrer).hostname.replace(/^www\./, "");
    return host && host !== ownHost.replace(/^www\./, "") ? host : undefined;
  } catch {
    return undefined;
  }
}

export function parseAttribution(url: URL, referrer: string): { attribution: Attribution; isCampaign: boolean } {
  const attribution: Attribution = {};
  for (const key of CAMPAIGN_KEYS) {
    const value = clean(url.searchParams.get(key));
    if (value) attribution[key] = value;
  }
  const isCampaign = Object.keys(attribution).length > 0;
  attribution.landing = clean(url.pathname);
  const host = externalHost(referrer, url.hostname);
  if (host) attribution.referrer = host;
  return { attribution, isCampaign };
}

/** A new campaign entry replaces the stored source; a plain page view only fills in when nothing is stored. */
export function nextAttribution(stored: Attribution | null, incoming: ReturnType<typeof parseAttribution>): Attribution {
  return incoming.isCampaign || !stored ? incoming.attribution : stored;
}

/** Known keys and short strings only: storage content is untrusted. */
export function sanitizeAttribution(input: Record<string, unknown>): Attribution {
  const result: Attribution = {};
  for (const key of KEYS) {
    const value = input[key];
    if (typeof value === "string" && clean(value)) result[key] = clean(value);
  }
  return result;
}

function read(): Attribution | null {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    return raw ? sanitizeAttribution(JSON.parse(raw) as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export function captureAttribution() {
  const next = nextAttribution(read(), parseAttribution(new URL(window.location.href), document.referrer));
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Blocked storage: the source just is not remembered.
  }
}

/** Event parameters naming the visit's source; empty when nothing is known. */
export function attributionParams(): Record<string, string> {
  const { utm_source: source, referrer, landing } = read() ?? {};
  const entry = source ?? referrer;
  return { ...(entry ? { entry_source: entry } : {}), ...(landing ? { entry_page: landing } : {}) };
}
