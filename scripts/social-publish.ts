import { config } from "dotenv";
import { and, arrayContains, asc, eq, lte, ne } from "drizzle-orm";

config({ path: ".env.local", quiet: true });

/**
 * Usage: npm run social:publish   (ops/uwh/lesson-notes-social.timer runs it every 15 minutes)
 * Publishes at most one approved post whose time has come. Without INSTAGRAM_USER_ID and
 * INSTAGRAM_ACCESS_TOKEN it only reports what it would publish and changes nothing.
 */
async function main() {
  const { db, pool } = await import("../src/db/client");
  const { socialPosts } = await import("../src/db/schema");
  const { InstagramError, instagramConfigFromEnv, publishToInstagram } = await import("../src/features/social/instagram");
  const { site } = await import("../src/features/landing/site");

  const [post] = await db
    .select()
    .from(socialPosts)
    // Only Instagram feed posts go out automatically; reels and TikTok/Facebook-only posts are published by hand.
    .where(and(eq(socialPosts.status, "approved"), lte(socialPosts.scheduledAt, new Date()), ne(socialPosts.format, "reel"), arrayContains(socialPosts.platforms, ["instagram"])))
    .orderBy(asc(socialPosts.scheduledAt))
    .limit(1);
  if (!post) {
    await pool.end();
    return;
  }

  const imageUrls = post.slides.map((_, index) => `${site.url}/social/${post.id}/${index + 1}.png`);
  const caption = [post.caption, post.hashtags.join(" ")].filter(Boolean).join("\n\n");
  const instagram = instagramConfigFromEnv();
  if (!instagram) {
    console.log(`[dry run] brak INSTAGRAM_USER_ID / INSTAGRAM_ACCESS_TOKEN; czeka: „${post.topic}” (${imageUrls.length} sl.)`);
    await pool.end();
    return;
  }

  try {
    const result = await publishToInstagram(instagram, imageUrls, caption);
    await db
      .update(socialPosts)
      .set({ status: "published", publishedAt: new Date(), platform: { ...post.platform, instagram: result }, error: null, updatedAt: new Date() })
      .where(eq(socialPosts.id, post.id));
    console.log(`Opublikowano „${post.topic}”: ${result.permalink ?? result.id}`);
  } catch (error) {
    const kind = error instanceof InstagramError ? error.kind : "fatal";
    const message = `${new Date().toISOString()} ${kind}: ${error instanceof Error ? error.message : String(error)}`;
    // Retryable errors keep the post in the queue for the next run; the rest need the teacher.
    await db
      .update(socialPosts)
      .set({ status: kind === "retryable" ? "approved" : "failed", error: message, updatedAt: new Date() })
      .where(eq(socialPosts.id, post.id));
    console.error(`Nie opublikowano „${post.topic}”: ${message}`);
    process.exitCode = 1;
  }
  await pool.end();
}

main();
