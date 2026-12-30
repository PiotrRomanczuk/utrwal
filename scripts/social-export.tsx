import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { config } from "dotenv";
import { ImageResponse } from "next/og";

config({ path: ".env.local", quiet: true });

const USAGE = `Usage: npm run social:export -- [--out out/social-plan] [--from YYYY-MM-DD] [--skip-video] [--force]
Every planned post (draft/approved with a date) into an upload package: <out>/<date-time-format-topic>/ with
slides as PNG (01.png… / a reel's cover.png), Remotion reels as reel.mp4 (video/ render:plan --all --out) and
manifest.json; plan.json lists them all. SHOW_SITE off (default) = no site address anywhere.`;

type Row = import("../src/features/social/export-manifest").ExportRow;
type Manifest = import("../src/features/social/export-manifest").PostManifest;

function option(name: string): string | undefined {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

async function loadRows(from: string | undefined): Promise<Row[]> {
  const { pool } = await import("../src/db/client");
  const { exportRow } = await import("../src/features/social/export-manifest");
  try {
    const { rows } = await pool.query(
      `select id, topic, format, theme, slides, caption, caption_short, hashtags, hashtags_short, platforms, series, production, sound_name, sound_bpm, scheduled_at
         from social_posts
        where status in ('draft', 'approved') and scheduled_at is not null
          and ($1::date is null or scheduled_at >= ($1::date at time zone 'Europe/Warsaw'))
        order by scheduled_at`,
      [from ?? null],
    );
    return rows.map((row) => exportRow.parse(row));
  } finally {
    await pool.end();
  }
}

/** Every slide of every post as PNG, rendered like the /social/[id]/[file] route (same SHOW_SITE switch). */
async function renderSlides(rows: Row[], out: string): Promise<number> {
  const { SlideFrame } = await import("../src/features/social/slide-frame");
  const { SLIDE_FONTS } = await import("../src/features/social/slide-fonts");
  const { slideSize } = await import("../src/features/social/slide-tokens");
  const { slideFiles } = await import("../src/features/social/export-paths");
  const { folderOf } = await import("../src/features/social/export-manifest");
  const fontDir = join(process.cwd(), "src/features/social/fonts");
  const fonts = SLIDE_FONTS.map((font) => ({ name: font.name, data: readFileSync(join(fontDir, font.file)), weight: font.weight, style: "normal" as const }));
  let count = 0;
  for (const row of rows) {
    const dir = join(out, folderOf(row));
    mkdirSync(dir, { recursive: true });
    const size = slideSize(row.format);
    const files = slideFiles(row.format, row.slides.length);
    for (const [index, slide] of row.slides.entries()) {
      const frame = <SlideFrame slide={slide} position={index + 1} total={row.slides.length} format={row.format} theme={row.theme} />;
      const image = new ImageResponse(frame, { width: size.width, height: size.height, fonts });
      writeFileSync(join(dir, files[index]), Buffer.from(await image.arrayBuffer()));
      count += 1;
    }
  }
  return count;
}

function renderReels(out: string, isForced: boolean) {
  const args = ["--prefix", "video", "run", "render:plan", "--", "--all", "--out", out, ...(isForced ? ["--force"] : [])];
  const result = spawnSync("npm", args, { stdio: "inherit", env: process.env });
  if (result.status !== 0) console.error("⚠️ render:plan zakończył się błędem; manifesty pokażą tylko istniejące pliki.");
}

async function writeManifests(rows: Row[], out: string): Promise<Manifest[]> {
  const { buildManifest, folderOf } = await import("../src/features/social/export-manifest");
  const { isSiteShown } = await import("../src/features/social/site");
  const manifests = rows.map((row) => {
    const dir = join(out, folderOf(row));
    const manifest = buildManifest(row, (file) => existsSync(join(dir, file)));
    writeFileSync(join(dir, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
    return manifest;
  });
  const index = { generated_at: new Date().toISOString(), show_site: isSiteShown(), posts: manifests.map((manifest, i) => ({ folder: folderOf(rows[i]), ...manifest })) };
  writeFileSync(join(out, "plan.json"), `${JSON.stringify(index, null, 2)}\n`);
  return manifests;
}

function printSummary(manifests: Manifest[], out: string) {
  const files = manifests.flatMap((manifest) => manifest.files);
  const reels = manifests.filter((manifest) => manifest.format === "reel");
  const missingVideo = reels.filter((manifest) => manifest.production === "remotion" && !manifest.files.includes("reel.mp4"));
  const label = (manifest: Manifest) => `  ${manifest.scheduled_local.replace("T", " ")} ${manifest.topic}`;
  console.log(`\n${out}: ${manifests.length} postów · PNG ${files.filter((file) => file.endsWith(".png")).length} · MP4 ${files.filter((file) => file.endsWith(".mp4")).length}`);
  console.log(`Rolki z głosem do nagrania (tylko cover.png): ${reels.filter((manifest) => manifest.needs_recording).length}`);
  if (missingVideo.length) console.log(`⚠️ Rolki Remotion bez MP4:\n${missingVideo.map(label).join("\n")}`);
  const silent = reels.filter((manifest) => !manifest.sound?.bpm);
  console.log(`Rolki bez dźwięku/BPM (tempo domyślne 1.5, dźwięk w aplikacji): ${silent.length}${silent.length ? `\n${silent.map(label).join("\n")}` : ""}`);
}

async function main() {
  const from = option("from");
  if (process.argv.includes("--help") || (from !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(from))) throw new Error(USAGE);
  const out = resolve(option("out") ?? "out/social-plan");
  const rows = await loadRows(from);
  console.log(`${rows.length} postów w planie → ${out}`);
  console.log(`Slajdy PNG: ${await renderSlides(rows, out)}`);
  if (!process.argv.includes("--skip-video")) renderReels(out, process.argv.includes("--force"));
  printSummary(await writeManifests(rows, out), out);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
