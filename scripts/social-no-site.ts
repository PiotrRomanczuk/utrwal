import { config } from "dotenv";

config({ path: ".env.local", quiet: true });

const USAGE = `Usage: npm run social:no-site -- [--apply] [--end YYYY-MM-DD]
Content plan without the website (features/social/no-site.ts): "link w bio" CTAs → neutral CTA, posts with a
site address → behind the end of the plan (default: last day of the posts that stay). Dry-run unless --apply.`;

type Row = { id: string; topic: string; format: string; caption: string; caption_short: string | null; slides: unknown; production: unknown; scheduled_at: Date };

function option(name: string): string | undefined {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

/** Host and database only: the password never reaches the terminal. */
function target(url: string | undefined): string {
  if (!url) throw new Error("DATABASE_URL is not set");
  const parsed = new URL(url);
  return `${parsed.hostname}:${parsed.port || 5432}${parsed.pathname}`;
}

type Plan = import("../src/features/social/no-site").NoSitePlan;
const COLUMNS = { caption: "caption", captionShort: "caption_short" } as const;
type Pool = import("pg").Pool;

async function printPlan(plan: Plan, label: Map<string, string>, total: number) {
  const { changedLines } = await import("../src/features/social/no-site");
  for (const edit of plan.edits) {
    const { removed, added } = changedLines(edit.before, edit.after);
    console.log(`\n~ ${edit.local.replace("T", " ")} ${label.get(edit.id)} (${edit.field})`);
    removed.forEach((line) => console.log(`  - ${line}`));
    added.forEach((line) => console.log(`  + ${line}`));
  }
  console.log(`\nPrzeniesione za koniec planu (adres strony w opisie albo na slajdzie):`);
  for (const move of plan.moves) console.log(`  ${move.from.replace("T", " ")} → ${move.to.replace("T", " ")}  ${label.get(move.id)}  ${move.id}`);
  for (const id of plan.leftovers) console.log(`⚠️ nadal odsyła do linku, popraw ręcznie: ${label.get(id)} ${id}`);
  const edited = new Set(plan.edits.map((edit) => edit.id)).size;
  console.log(`\nPostów w planie: ${total} · zmienione posty (opis/slajd): ${edited} · przeniesione: ${plan.moves.length} · do ręcznej poprawki: ${plan.leftovers.length}`);
}

/** All changes in one transaction. */
async function applyPlan(pool: Pool, plan: Plan) {
  const { fromWarsawLocal } = await import("../src/features/social/schedule");
  const client = await pool.connect();
  try {
    await client.query("begin");
    for (const edit of plan.edits) {
      if (edit.field === "slides") await client.query(`update social_posts set slides = $2::jsonb, updated_at = now() where id = $1`, [edit.id, JSON.stringify(edit.value)]);
      else await client.query(`update social_posts set ${COLUMNS[edit.field]} = $2, updated_at = now() where id = $1`, [edit.id, edit.value]);
    }
    for (const move of plan.moves) await client.query(`update social_posts set scheduled_at = $2, updated_at = now() where id = $1`, [move.id, fromWarsawLocal(move.to)]);
    await client.query("commit");
    console.log("Zapisano.");
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

async function main() {
  const end = option("end");
  if (process.argv.includes("--help") || (end !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(end))) throw new Error(USAGE);
  const isApply = process.argv.includes("--apply");
  console.log(`Baza: ${target(process.env.DATABASE_URL)} · ${isApply ? "ZAPIS (--apply)" : "dry-run"}`);

  const { pool } = await import("../src/db/client");
  const { planNoSite } = await import("../src/features/social/no-site");
  const { toWarsawLocal } = await import("../src/features/social/schedule");
  try {
    const { rows } = await pool.query<Row>(
      `select id, topic, format, caption, caption_short, slides, production, scheduled_at from social_posts
        where status in ('draft', 'approved') and scheduled_at is not null order by scheduled_at`,
    );
    const posts = rows.map((row) => ({ id: row.id, local: toWarsawLocal(row.scheduled_at), caption: row.caption, captionShort: row.caption_short, slides: row.slides, production: row.production }));
    const plan = planNoSite(posts, end);
    await printPlan(plan, new Map(rows.map((row) => [row.id, `[${row.format}] ${row.topic}`])), posts.length);
    if (isApply) await applyPlan(pool, plan);
    else console.log("Dry-run: nic nie zapisano. Zapis: --apply.");
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
