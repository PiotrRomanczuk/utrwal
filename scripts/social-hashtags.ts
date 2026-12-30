import { config } from "dotenv";
import { and, eq, gt, inArray, isNotNull } from "drizzle-orm";

config({ path: ".env.local", quiet: true });

const USAGE = `Usage (npm run social:hashtags -- …):
  list [instagram|tiktok]                          the library with the last measurement
  add <instagram|tiktok|all> <layer> <#tag> [--series s] [--keywords "a,b"]
  measure <#tag> <instagram|tiktok> [--posts N] [--views N] --source "…"
  status <#tag> <instagram|tiktok> <kandydat|aktywny|wycofany>
  assign                                           re-tag upcoming planned posts from the active tags`;

/** Minimum active tags of a platform before assign replaces a post's tags (otherwise a post would lose them). */
const MIN_ACTIVE = 3;

function option(name: string): string | undefined {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

async function main() {
  const [command, ...args] = process.argv.slice(2).filter((arg, index, all) => !arg.startsWith("--") && !all[index - 1]?.startsWith("--"));
  const { db, pool } = await import("../src/db/client");
  const { socialHashtags } = await import("../src/db/schema-hashtags");
  const { socialPosts } = await import("../src/db/schema");
  const { HASHTAG_PLATFORMS, LAYERS, MAX_TAGS, pickHashtags } = await import("../src/features/social/hashtags");
  const platformOf = (value: string | undefined) => HASHTAG_PLATFORMS.find((platform) => platform === value);
  const byTag = (tag: string, platform: string) => and(eq(socialHashtags.tag, tag), eq(socialHashtags.platform, platform));
  try {
    if (command === "list") {
      const rows = await db.select().from(socialHashtags).orderBy(socialHashtags.platform, socialHashtags.layer, socialHashtags.tag);
      for (const row of rows.filter((item) => !args[0] || item.platform === args[0])) {
        const numbers = [row.postsCount && `${row.postsCount} postów`, row.viewsCount && `${row.viewsCount} wyśw.`].filter(Boolean).join(", ");
        const measured = row.measuredAt ? `${numbers} (${row.measuredAt.toISOString().slice(0, 10)}, ${row.source})` : "niezmierzony";
        console.log(`${row.platform.padEnd(9)} ${row.layer.padEnd(6)} ${(row.series ?? "").padEnd(8)} ${row.status.padEnd(9)} ${row.tag.padEnd(28)} ${measured}`);
      }
      return;
    }
    if (command === "add") {
      const [target, layer, tag] = args;
      const platforms = target === "all" ? [...HASHTAG_PLATFORMS] : [platformOf(target)].filter((item) => item !== undefined);
      if (!platforms.length || !LAYERS.some((item) => item === layer) || !/^#[\p{L}\p{N}_]+$/u.test(tag ?? "")) throw new Error(USAGE);
      const keywords = (option("keywords") ?? "").split(",").map((item) => item.trim().toLowerCase()).filter(Boolean);
      const status = layer === "marka" ? ("aktywny" as const) : ("kandydat" as const);
      await db.insert(socialHashtags).values(platforms.map((platform) => ({ tag, platform, layer, series: option("series") ?? null, keywords, status }))).onConflictDoNothing();
      return console.log(`Dodano ${tag} (${platforms.join(", ")}, ${layer}, ${status})`);
    }
    if (command === "measure" || command === "status") {
      const [tag, platform, status] = args;
      if (!tag || !platformOf(platform)) throw new Error(USAGE);
      const values =
        command === "measure"
          ? { postsCount: option("posts") ? Number(option("posts")) : null, viewsCount: option("views") ? Number(option("views")) : null, source: option("source") ?? null, measuredAt: new Date() }
          : { status: status as "kandydat" | "aktywny" | "wycofany" };
      if (command === "status" && !["kandydat", "aktywny", "wycofany"].includes(status ?? "")) throw new Error(USAGE);
      const updated = await db.update(socialHashtags).set(values).where(byTag(tag, platform)).returning({ id: socialHashtags.id });
      return console.log(updated.length ? `Zapisano ${tag} (${platform})` : `Nie ma ${tag} (${platform}) w bibliotece`);
    }
    if (command === "assign") {
      const active = await db.select().from(socialHashtags).where(eq(socialHashtags.status, "aktywny"));
      const ready = Object.fromEntries(HASHTAG_PLATFORMS.map((platform) => [platform, active.filter((row) => row.platform === platform)]));
      const posts = await db
        .select()
        .from(socialPosts)
        .where(and(isNotNull(socialPosts.series), inArray(socialPosts.status, ["draft", "approved"]), gt(socialPosts.scheduledAt, new Date())));
      let changed = 0;
      for (const post of posts) {
        const texts = [post.topic, post.caption, JSON.stringify(post.slides)];
        const tag = (platform: "instagram" | "tiktok") => pickHashtags({ series: post.series, texts }, ready[platform], MAX_TAGS[platform]);
        const isInstagramReady = ready.instagram.length >= MIN_ACTIVE && post.platforms.some((item) => item !== "tiktok");
        const isTiktokReady = ready.tiktok.length >= MIN_ACTIVE && post.platforms.includes("tiktok");
        if (!isInstagramReady && !isTiktokReady) continue;
        await db
          .update(socialPosts)
          .set({ ...(isInstagramReady && { hashtags: tag("instagram") }), ...(isTiktokReady && { hashtagsShort: tag("tiktok") }), updatedAt: new Date() })
          .where(eq(socialPosts.id, post.id));
        changed++;
      }
      for (const platform of HASHTAG_PLATFORMS) if (ready[platform].length < MIN_ACTIVE) console.log(`${platform}: tylko ${ready[platform].length} aktywnych tagów (min. ${MIN_ACTIVE}), tagi postów bez zmian.`);
      return console.log(`Przetagowane posty: ${changed} z ${posts.length}`);
    }
    throw new Error(USAGE);
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
