/**
 * Minimal Instagram content publishing (Graph API): one image or a carousel of up to 10 images
 * fetched by Instagram from public URLs. Works with a Facebook-Login page token
 * (graph.facebook.com) or an Instagram-Login token (graph.instagram.com); the base URL decides.
 */
export type InstagramConfig = { baseUrl: string; igUserId: string; accessToken: string };
export type Fetch = (url: string, init?: RequestInit) => Promise<Response>;
export type PublishResult = { id: string; permalink: string | null };
export type ErrorKind = "retryable" | "fatal" | "auth";

export class InstagramError extends Error {
  constructor(
    message: string,
    readonly kind: ErrorKind,
    readonly code?: number,
  ) {
    super(message);
  }
}

const RETRYABLE_CODES = new Set([1, 2, 4, 17, 32, 613, 9007]);

/** Same split as the Marszal publisher: retry later, fix the token, or give up on this post. */
export function classify(status: number, code?: number): ErrorKind {
  if (status === 429 || status >= 500 || (code !== undefined && RETRYABLE_CODES.has(code))) return "retryable";
  if (code === 190 || status === 401) return "auth";
  return "fatal";
}

async function call(fetchFn: Fetch, config: InstagramConfig, path: string, params: Record<string, string>, method: "GET" | "POST" = "POST") {
  const query = new URLSearchParams({ ...params, access_token: config.accessToken });
  const url = `${config.baseUrl}/${path}`;
  const response = method === "GET" ? await fetchFn(`${url}?${query}`) : await fetchFn(url, { method: "POST", body: query });
  const body = (await response.json().catch(() => ({}))) as { id?: string; error?: { message?: string; code?: number } } & Record<string, unknown>;
  if (!response.ok || body.error) {
    const code = body.error?.code;
    throw new InstagramError(body.error?.message ?? `HTTP ${response.status}`, classify(response.status, code), code);
  }
  return body;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Containers process asynchronously; publishing before FINISHED fails with code 9007. */
async function waitUntilReady(fetchFn: Fetch, config: InstagramConfig, containerId: string, pollMs: number, attempts = 20) {
  for (let attempt = 0; attempt < attempts; attempt++) {
    const { status_code: status } = await call(fetchFn, config, containerId, { fields: "status_code" }, "GET");
    if (status === "FINISHED") return;
    if (status === "ERROR" || status === "EXPIRED") throw new InstagramError(`Kontener ${containerId}: ${String(status)}`, "fatal");
    await sleep(pollMs);
  }
  throw new InstagramError(`Kontener ${containerId} nie był gotowy na czas`, "retryable");
}

export async function publishToInstagram(
  config: InstagramConfig,
  imageUrls: string[],
  caption: string,
  { fetchFn = fetch, pollMs = 3000 }: { fetchFn?: Fetch; pollMs?: number } = {},
): Promise<PublishResult> {
  if (imageUrls.length < 1 || imageUrls.length > 10) throw new InstagramError("Od 1 do 10 obrazów", "fatal");
  const media = `${config.igUserId}/media`;
  let containerId: string;
  if (imageUrls.length === 1) {
    containerId = String((await call(fetchFn, config, media, { image_url: imageUrls[0], caption })).id);
  } else {
    const children: string[] = [];
    for (const imageUrl of imageUrls) {
      children.push(String((await call(fetchFn, config, media, { image_url: imageUrl, is_carousel_item: "true" })).id));
    }
    for (const child of children) await waitUntilReady(fetchFn, config, child, pollMs);
    containerId = String((await call(fetchFn, config, media, { media_type: "CAROUSEL", children: children.join(","), caption })).id);
  }
  await waitUntilReady(fetchFn, config, containerId, pollMs);
  const published = await call(fetchFn, config, `${config.igUserId}/media_publish`, { creation_id: containerId });
  const id = String(published.id);
  const details = await call(fetchFn, config, id, { fields: "permalink" }, "GET").catch(() => ({ permalink: null }));
  return { id, permalink: typeof details.permalink === "string" ? details.permalink : null };
}

export function instagramConfigFromEnv(env: NodeJS.ProcessEnv = process.env): InstagramConfig | null {
  const { INSTAGRAM_USER_ID: igUserId, INSTAGRAM_ACCESS_TOKEN: accessToken } = env;
  if (!igUserId || !accessToken) return null;
  return { baseUrl: env.INSTAGRAM_GRAPH_BASE ?? "https://graph.facebook.com/v24.0", igUserId, accessToken };
}
