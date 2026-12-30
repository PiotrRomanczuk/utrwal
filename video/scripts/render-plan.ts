/**
 * Renders the Remotion reels of the content plan straight from the database (social_posts.production) to
 * out/plan/<YYYY-MM-DD-HHMM>-<slug>.mp4, on the beat of each reel's sound (sound_bpm → tempo), and marks them
 * `rendered` with the file path. Voice-over reels are recorded by hand and skipped.
 *
 * Usage: npm run render:plan -- [--from YYYY-MM-DD] [--days 7] [--draft] [--force]
 *        npm run render:plan -- --all --out <dir>   every planned reel into the upload package
 *                                                   (<dir>/<post folder>/reel.mp4, existing files kept unless --force)
 *        npm run render:plan -- --only <topic part> --preview-audio <sound.mp3>   (check the beat; not saved to the DB)
 * SHOW_SITE (env or ../.env.local) decides whether the end badge shows the site or the handle; default: handle.
 * DATABASE_URL comes from the environment or ../.env.local; for production open a tunnel first.
 */
import { copyFileSync, existsSync, mkdirSync, statSync } from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { enableTailwind } from "@remotion/tailwind-v4";
import { config } from "dotenv";
import pg from "pg";
import { postFolder, REEL_FILE, slug } from "../../src/features/social/export-paths";
import { tempoForBpm } from "../../src/features/social/tempo";
import { siteEnv } from "../src/site";

const root = path.resolve(import.meta.dirname, "..");
config({ path: path.join(root, "..", ".env.local"), quiet: true });

const option = (name: string) => {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 ? process.argv[index + 1] : undefined;
};
const isDraft = process.argv.includes("--draft");
const isForced = process.argv.includes("--force");
const isAll = process.argv.includes("--all");
const outDir = option("out") ? path.resolve(option("out") ?? "") : undefined;
const audioFile = option("preview-audio");
const only = option("only");
const from = option("from") ?? new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Warsaw" }).format(new Date());
const days = Number(option("days") ?? 7);

type Row = { id: string; topic: string; format: string; local: string; iso: string; theme: string; production: { template: string; props: Record<string, unknown> }; sound_bpm: number | null; sound_name: string | null };

/** In the upload package the file decides (rerun = resume); otherwise the todo status does. */
async function loadReels(pool: pg.Pool): Promise<Row[]> {
  const { rows } = await pool.query<Row>(
    `select id, topic, format, theme, production, sound_bpm, sound_name,
            to_char(scheduled_at at time zone 'Europe/Warsaw', 'YYYY-MM-DD-HH24MI') as local,
            to_char(scheduled_at at time zone 'Europe/Warsaw', 'YYYY-MM-DD"T"HH24:MI') as iso
       from social_posts
      where production->>'kind' = 'remotion' and status in ('draft', 'approved') and scheduled_at is not null
        and ($5::boolean or (scheduled_at >= ($1::date at time zone 'Europe/Warsaw') and scheduled_at < (($1::date + $2::int) at time zone 'Europe/Warsaw')))
        and (video_status in ('todo') or $3::boolean)
        and ($4::text is null or topic ilike '%' || $4 || '%')
      order by scheduled_at`,
    [from, days, isForced || Boolean(audioFile) || Boolean(outDir), only ?? null, isAll],
  );
  return rows;
}

function previewAudioPath(): string | undefined {
  if (!audioFile) return undefined;
  const file = `.preview/${path.basename(audioFile)}`;
  mkdirSync(path.join(root, "public", ".preview"), { recursive: true });
  copyFileSync(audioFile, path.join(root, "public", file));
  return file;
}

/** Absolute output path of a reel. */
function outputFor(row: Row, isPreview: boolean): string {
  if (outDir) return path.join(outDir, postFolder(row.iso, row.format, row.topic), REEL_FILE);
  return path.join(root, "out", "plan", `${row.local}-${slug(row.topic)}${isPreview ? "-preview" : ""}.mp4`);
}

async function renderReel(pool: pg.Pool, serveUrl: string, row: Row, previewAudio: string | undefined) {
  const fit = tempoForBpm(row.sound_bpm);
  const props = { ...row.production.props, theme: row.theme, tempo: fit.tempo, ...(previewAudio && { previewAudio }) };
  const output = outputFor(row, Boolean(previewAudio));
  if (outDir && !isForced && existsSync(output)) return console.log(`${path.relative(process.cwd(), output)}: jest, pomijam`);
  mkdirSync(path.dirname(output), { recursive: true });
  const started = Date.now();
  const envVariables = siteEnv();
  const composition = await selectComposition({ serveUrl, id: row.production.template, inputProps: props, envVariables });
  await renderMedia({ composition, serveUrl, codec: "h264", outputLocation: output, inputProps: props, envVariables, ...(isDraft && { scale: 0.5, crf: 32, jpegQuality: 60 }) });
  const sound = row.sound_bpm ? `${row.sound_name ?? "dźwięk"} ${row.sound_bpm} BPM → tempo ${fit.tempo} (zmiana co ${fit.beatsPerStep} bit.)` : "bez BPM → tempo 1.5";
  const warning = fit.isReadable ? "" : "  ⚠️ to BPM nie daje czytelnego tempa, rozważ inny dźwięk";
  console.log(`${path.relative(process.cwd(), output)}: ${(composition.durationInFrames / composition.fps).toFixed(1)} s, ${sound}, ${((Date.now() - started) / 1000).toFixed(1)} s, ${(statSync(output).size / 1e6).toFixed(2)} MB${warning}`);
  const videoPath = path.relative(path.join(root, ".."), output);
  if (!previewAudio && !isDraft) await pool.query(`update social_posts set video_status = 'rendered', video_path = $2, updated_at = now() where id = $1`, [row.id, videoPath]);
}

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
try {
  const rows = await loadReels(pool);
  if (!rows.length) console.log(isAll ? "Brak rolek Remotion w planie." : `Brak rolek Remotion do renderu od ${from} przez ${days} dni.`);
  const previewAudio = previewAudioPath();
  const serveUrl = rows.length ? await bundle({ entryPoint: path.join(root, "src/index.ts"), webpackOverride: (webpack) => enableTailwind(webpack) }) : "";
  for (const row of rows) await renderReel(pool, serveUrl, row, previewAudio);
} finally {
  await pool.end();
}
