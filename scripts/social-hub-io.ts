import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import type { MediaFacts } from "../src/features/social/hub-push";

/** PNG width × height from the IHDR chunk (no image library needed). */
function pngSize(path: string): { width: number; height: number } {
  const header = readFileSync(path).subarray(16, 24);
  return { width: header.readUInt32BE(0), height: header.readUInt32BE(4) };
}

function videoFacts(path: string) {
  const out = execFileSync("ffprobe", ["-v", "error", "-show_entries", "stream=codec_type,codec_name,width,height:format=duration", "-of", "json", path]).toString();
  const probe = JSON.parse(out) as { streams: { codec_type: string; codec_name: string; width?: number; height?: number }[]; format: { duration: string } };
  const video = probe.streams.find((s) => s.codec_type === "video");
  return {
    size: { width: video?.width ?? 0, height: video?.height ?? 0 },
    video: { codec: video?.codec_name ?? "?", durationSec: Number(probe.format.duration), hasAudio: probe.streams.some((s) => s.codec_type === "audio") },
  };
}

export function mediaFacts(dir: string, files: string[]): MediaFacts {
  const facts: MediaFacts = { size: {} };
  for (const file of files) {
    try {
      if (file.endsWith(".mp4")) {
        const v = videoFacts(`${dir}/${file}`);
        facts.size[file] = v.size;
        facts.video = v.video;
      } else facts.size[file] = pngSize(`${dir}/${file}`);
    } catch { /* missing file → reported by qualityIssues */ }
  }
  return facts;
}

/** Minimal hub client (Bearer key, own User-Agent: Cloudflare blocks default agents). */
export function hubClient(base: string, key: string) {
  const headers = { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "User-Agent": "lesson-notes-push/1.0" };
  async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
    const res = await fetch(`${base}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
    const text = await res.text();
    if (!res.ok) throw new Error(`${method} ${path} → ${res.status} ${text.slice(0, 200)}`);
    return JSON.parse(text) as T;
  }
  async function upload(source: string, dir: string, file: string) {
    const contentType = file.endsWith(".mp4") ? "video/mp4" : "image/png";
    const signed = await call<{ signedUrl: string; fallbackSignedUrl?: string; storagePath: string; publicUrl: string }>("POST", "/api/source/media", { source, fileName: file, contentType });
    const bytes = readFileSync(`${dir}/${file}`);
    for (const url of [signed.signedUrl, signed.fallbackSignedUrl].filter(Boolean) as string[]) {
      try {
        const put = await fetch(url, { method: "PUT", headers: { "Content-Type": contentType, "User-Agent": "lesson-notes-push/1.0" }, body: bytes });
        if (put.ok) return { publicUrl: signed.publicUrl, storagePath: signed.storagePath };
      } catch { /* try the fallback URL */ }
    }
    throw new Error(`upload failed: ${file}`);
  }
  async function transcode(url: string): Promise<{ jobId: string; url: string }> {
    const { jobId } = await call<{ jobId: string }>("POST", "/api/source/media/transcode", { url, postType: "REEL" });
    for (let i = 0; i < 120; i++) {
      await new Promise((r) => setTimeout(r, 3000));
      const job = await call<{ status: string; result: { url: string } | null; error: string | null }>("GET", `/api/source/media/transcode/${jobId}`);
      if (job.status === "done" && job.result) return { jobId, url: job.result.url };
      if (job.status === "failed") throw new Error(`transcode failed: ${job.error}`);
    }
    throw new Error("transcode timeout");
  }
  return { call, upload, transcode };
}
