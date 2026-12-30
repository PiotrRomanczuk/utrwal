export const LAYERS = ["marka", "seria", "temat", "ogolny"] as const;
export const HASHTAG_PLATFORMS = ["instagram", "tiktok"] as const;

/** Instagram allows 5 tags per post (2025-12); TikTok captions stay short. */
export const MAX_TAGS = { instagram: 5, tiktok: 4 } as const;

export type HashtagRow = { tag: string; layer: string; series: string | null; keywords: string[] };
export type TaggedPost = { series: string | null; texts: string[] };

/** Stable small number from a string, so a post keeps its general tag across re-runs. */
function seed(text: string): number {
  return [...text].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 9973, 7);
}

/**
 * Layered pick from the active tags of one platform: 1 brand, up to 2 for the post's series, up to 2 topic
 * tags whose keywords appear in the post, then general tags (rotated per post) up to `max`.
 */
export function pickHashtags(post: TaggedPost, active: readonly HashtagRow[], max: number): string[] {
  const text = post.texts.join(" ").toLowerCase();
  const of = (layer: string) => active.filter((row) => row.layer === layer);
  const brand = of("marka").slice(0, 1);
  const series = of("seria").filter((row) => row.series === post.series).slice(0, 2);
  const topic = of("temat")
    .filter((row) => row.keywords.some((keyword) => text.includes(keyword.toLowerCase())))
    .slice(0, 2);
  const general = of("ogolny");
  const start = general.length ? seed(text) % general.length : 0;
  const rotated = [...general.slice(start), ...general.slice(0, start)];
  const picked = [...brand, ...series, ...topic, ...rotated].map((row) => row.tag);
  return [...new Set(picked)].slice(0, max);
}
