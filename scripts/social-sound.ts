import { config } from "dotenv";
import { and, asc, eq, gte, lt, sql } from "drizzle-orm";

config({ path: ".env.local", quiet: true });

const USAGE = `Usage (npm run social:sound -- …):
  list --from YYYY-MM-DD [--days 7]                                  reels with their sound, BPM and tempo
  set --name "…" --bpm N --from YYYY-MM-DD [--days 1] [--slot HH:MM] [--series s]
A changed BPM sends an already rendered Remotion reel back to "todo", so render:plan makes it again.`;

function option(name: string): string | undefined {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

async function main() {
  const command = process.argv[2];
  const from = option("from");
  if (!from || !/^\d{4}-\d{2}-\d{2}$/.test(from) || (command !== "list" && command !== "set")) throw new Error(USAGE);
  const days = Number(option("days") ?? (command === "list" ? 7 : 1));
  const { db, pool } = await import("../src/db/client");
  const { socialPosts } = await import("../src/db/schema");
  const { tempoForBpm } = await import("../src/features/social/tempo");
  const local = sql<string>`to_char(${socialPosts.scheduledAt} at time zone 'Europe/Warsaw', 'YYYY-MM-DD HH24:MI')`;
  const inRange = and(
    eq(socialPosts.format, "reel"),
    gte(socialPosts.scheduledAt, sql`(${from}::date at time zone 'Europe/Warsaw')`),
    lt(socialPosts.scheduledAt, sql`((${from}::date + ${days}::int) at time zone 'Europe/Warsaw')`),
    option("slot") ? sql`to_char(${socialPosts.scheduledAt} at time zone 'Europe/Warsaw', 'HH24:MI') = ${option("slot")}` : undefined,
    option("series") ? eq(socialPosts.series, option("series") ?? "") : undefined,
  );
  try {
    if (command === "list") {
      const rows = await db.select({ local, topic: socialPosts.topic, kind: sql<string>`${socialPosts.production}->>'kind'`, name: socialPosts.soundName, bpm: socialPosts.soundBpm, status: socialPosts.videoStatus }).from(socialPosts).where(inRange).orderBy(asc(socialPosts.scheduledAt));
      for (const row of rows) {
        const fit = tempoForBpm(row.bpm);
        const sound = row.bpm ? `${row.name} · ${row.bpm} BPM → tempo ${fit.tempo}${fit.isReadable ? "" : " ⚠️"}` : "bez dźwięku";
        console.log(`${row.local}  ${(row.kind ?? "").padEnd(8)} ${(row.status ?? "").padEnd(9)} ${row.topic.slice(0, 40).padEnd(40)} ${sound}`);
      }
      return;
    }
    const name = option("name");
    const bpm = Number(option("bpm"));
    if (!name || !Number.isInteger(bpm) || bpm < 40 || bpm > 240) throw new Error(USAGE);
    const fit = tempoForBpm(bpm);
    const updated = await db
      .update(socialPosts)
      .set({
        soundName: name,
        soundBpm: bpm,
        // A Remotion reel already rendered at another BPM has to be rendered again.
        videoStatus: sql`case when ${socialPosts.production}->>'kind' = 'remotion' and ${socialPosts.videoStatus} in ('rendered', 'ready') and ${socialPosts.soundBpm} is distinct from ${bpm} then 'todo'::video_status else ${socialPosts.videoStatus} end`,
        updatedAt: new Date(),
      })
      .where(inRange)
      .returning({ topic: socialPosts.topic });
    console.log(`„${name}” ${bpm} BPM → tempo ${fit.tempo} (zmiana co ${fit.beatsPerStep} bit.) dla ${updated.length} rolek`);
    if (!fit.isReadable) console.log("⚠️ To BPM nie daje czytelnego tempa (ok. 105–120 BPM): rolki Remotion wyjdą za szybkie albo za długie.");
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
