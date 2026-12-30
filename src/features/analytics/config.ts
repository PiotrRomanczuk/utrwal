export const GA_ID = process.env.NEXT_PUBLIC_GA_ID;
const CLARITY = process.env.NEXT_PUBLIC_CLARITY_ID;
/** Validated because the id goes straight into an inline script. */
export const CLARITY_ID = CLARITY && /^[a-z0-9]{6,16}$/i.test(CLARITY) ? CLARITY : undefined;

/** Without these two nothing needs consent, so no banner and no footer button. */
export const NEEDS_CONSENT = Boolean(GA_ID || CLARITY_ID);
