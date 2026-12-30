export type Campaign = { utmSource: string | null; utmMedium: string | null; utmCampaign: string | null };

const NONE: Campaign = { utmSource: null, utmMedium: null, utmCampaign: null };

/** Keeps a tag short and plain, e.g. "Instagram " → "instagram"; anything odd becomes null. */
function tag(value: string | null): string | null {
  const clean = value?.trim().toLowerCase().slice(0, 64) ?? "";
  return /^[a-z0-9._-]+$/.test(clean) ? clean : null;
}

/**
 * The utm_* tags of the page the form was sent from. A Server Action posts to the page itself, so
 * the browser's Referer is that page's URL with its query: no cookie or storage is needed.
 */
export function campaignFromReferer(referer: string | null): Campaign {
  if (!referer) return NONE;
  let params: URLSearchParams;
  try {
    params = new URL(referer).searchParams;
  } catch {
    return NONE;
  }
  return { utmSource: tag(params.get("utm_source")), utmMedium: tag(params.get("utm_medium")), utmCampaign: tag(params.get("utm_campaign")) };
}
