import { config } from "dotenv";
import { readdirSync, readFileSync, existsSync } from "node:fs";
import type { PostManifest } from "../src/features/social/export-manifest";
import { planHubPosts, qualityIssues, type HubPush } from "../src/features/social/hub-push";
import { hubClient, mediaFacts } from "./social-hub-io";

config({ path: ".env.local", quiet: true });

const USAGE = `Usage: npm run social:push -- --from YYYY-MM-DD --to YYYY-MM-DD [--audio audio.json] [--out out/social-plan] [--apply]
Upload package → social-hub drafts (CORE-6). Dry-run prints the plan + quality issues; --apply uploads and pushes
posts without issues. audio.json: { "<post id>": { "audio_id": "…", "audio_volume": 80 } } (IG music library).
Env: HUB_URL, HUB_API_KEY (scope content:write), HUB_BRAND (default angielski-z-piotrem).`;

const option = (name: string) => { const i = process.argv.indexOf(`--${name}`); return i >= 0 ? process.argv[i + 1] : undefined; };
const SOURCE = "lesson-notes";
type Audio = Record<string, { audio_id: string; audio_volume?: number }>;

function manifests(out: string, from: string, to: string): { dir: string; m: PostManifest }[] {
  return readdirSync(out).filter((d) => d.slice(0, 10) >= from && d.slice(0, 10) <= to && existsSync(`${out}/${d}/manifest.json`)).sort()
    .map((d) => ({ dir: `${out}/${d}`, m: JSON.parse(readFileSync(`${out}/${d}/manifest.json`, "utf8")) as PostManifest }));
}

async function send(hub: ReturnType<typeof hubClient>, brand: string, dir: string, m: PostManifest, p: HubPush, audio?: Audio[string]) {
  const content: Record<string, unknown> = { platform: p.platform, postType: p.postType, caption: p.caption, title: m.topic };
  if (p.postType === "CAROUSEL") {
    const slides = [];
    for (const f of p.files) { const u = await hub.upload(SOURCE, dir, f); slides.push({ url: u.publicUrl, mediaType: "IMAGE", storagePath: u.storagePath, dimensions: { width: 1080, height: 1350 } }); }
    content.carouselMedia = slides;
  } else if (p.postType === "REEL") {
    const raw = await hub.upload(SOURCE, dir, "reel.mp4");
    const done = await hub.transcode(raw.publicUrl);
    Object.assign(content, { mediaUrl: done.url, mediaType: "VIDEO", transcodeJobId: done.jobId, shareToFeed: true });
    if (existsSync(`${dir}/cover.png`)) {
      const cover = (await hub.upload(SOURCE, dir, "cover.png")).publicUrl;
      Object.assign(content, { coverUrl: cover, thumbnailUrl: cover });  // IG cover + hub card preview
    }
    if (audio) content.audioConfig = { audio_id: audio.audio_id, audio_volume: audio.audio_volume ?? 80, video_volume: 0 };
  } else {
    const u = await hub.upload(SOURCE, dir, p.files[0]);
    Object.assign(content, { mediaUrl: u.publicUrl, mediaType: "IMAGE", storagePath: u.storagePath, dimensions: { width: 1080, height: 1350 } });
  }
  return hub.call<{ created: boolean; item: { id: string } }>("POST", "/api/source/content", {
    brand, source: SOURCE, externalId: p.externalId, scheduledTime: Date.parse(m.scheduled_at),
    metadata: { socialPostId: m.id, format: m.format, topic: m.topic, series: m.series }, content,
  });
}

async function main() {
  const from = option("from"), to = option("to");
  if (!from || !to) return console.log(USAGE);
  const apply = process.argv.includes("--apply");
  const audio: Audio = option("audio") ? JSON.parse(readFileSync(option("audio")!, "utf8")) : {};
  const brand = process.env.HUB_BRAND ?? "angielski-z-piotrem";
  const hub = apply ? hubClient(process.env.HUB_URL ?? "https://socialhub.romanczuk.online", process.env.HUB_API_KEY ?? "") : null;
  const done = hub ? new Map((await hub.call<{ items: { externalId: string; status: string }[] }>("GET", `/api/source/content?brand=${brand}&source=${SOURCE}`)).items.map((i) => [i.externalId, i.status])) : new Map();
  let sent = 0, blocked = 0;

  for (const { dir, m } of manifests(option("out") ?? "out/social-plan", from, to)) {
    const plan = planHubPosts(m);
    console.log(`\n${m.scheduled_local} ${m.format} — ${m.topic}`);
    for (const s of plan.skipped) console.log(`  · pominięte ${s.platform}: ${s.reason}`);
    for (const p of plan.pushes) {
      const issues = qualityIssues(p, new Date(m.scheduled_at), new Date(), mediaFacts(dir, p.files), audio[m.id]?.audio_id);
      const label = `${p.platform} ${p.postType}${audio[m.id] ? ` + muzyka ${audio[m.id].audio_id}` : ""}`;
      if (issues.length) { blocked++; console.log(`  ✗ ${label}: ${issues.join("; ")}`); continue; }
      if (!hub) { console.log(`  ✓ ${label} (${p.files.length} plik(i), opis ${p.caption.length} zn.)`); continue; }
      if (done.has(p.externalId) && done.get(p.externalId) !== "draft") { console.log(`  = ${label}: już ${done.get(p.externalId)} w hubie`); continue; }
      const res = await send(hub, brand, dir, m, p, audio[m.id]);
      sent++;
      console.log(`  → ${label}: ${res.created ? "nowy szkic" : "szkic zaktualizowany"} ${res.item.id.slice(0, 8)}`);
    }
  }
  console.log(`\n${apply ? `Wysłane: ${sent}` : "Tryb próbny"}, zablokowane przez kontrolę jakości: ${blocked}.`);
}

main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
