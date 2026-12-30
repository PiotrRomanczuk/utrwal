import { z } from "zod";
import { PLATFORMS, production } from "./plan-schema";
import { POST_FORMATS, POST_THEMES, slideInput } from "./post-schema";
import { toWarsawLocal } from "./schedule";
import { COVER_FILE, postFolder, REEL_FILE, slideFiles } from "./export-paths";

/** A planned post as read from social_posts for the upload package; validated, since jsonb columns are untyped. */
export const exportRow = z.object({
  id: z.string().uuid(),
  topic: z.string(),
  format: z.enum(POST_FORMATS),
  theme: z.enum(POST_THEMES),
  slides: z.array(slideInput).min(1),
  caption: z.string(),
  caption_short: z.string().nullable(),
  hashtags: z.array(z.string()),
  hashtags_short: z.array(z.string()),
  platforms: z.array(z.enum(PLATFORMS)),
  series: z.string().nullable(),
  production: production.nullable(),
  sound_name: z.string().nullable(),
  sound_bpm: z.number().nullable(),
  scheduled_at: z.date(),
});

export type ExportRow = z.infer<typeof exportRow>;

/** What the hub import reads: one manifest.json per post folder, files relative to that folder. */
export type PostManifest = {
  id: string;
  scheduled_at: string;
  scheduled_local: string;
  format: ExportRow["format"];
  platforms: ExportRow["platforms"];
  caption: string;
  caption_short: string | null;
  hashtags: string[];
  hashtags_short: string[];
  files: string[];
  topic: string;
  series: string | null;
  production: "remotion" | "voice" | null;
  needs_recording: boolean;
  sound: { name: string | null; bpm: number | null } | null;
};

export function folderOf(row: ExportRow): string {
  return postFolder(toWarsawLocal(row.scheduled_at), row.format, row.topic);
}

/** Files the post should have, in upload order: the video first for a reel, then its cover; slides in order. */
export function expectedFiles(row: ExportRow): string[] {
  if (row.format !== "reel") return slideFiles(row.format, row.slides.length);
  return row.production?.kind === "remotion" ? [REEL_FILE, COVER_FILE] : [COVER_FILE];
}

/** `present` = files that exist in the folder; a voice reel lists only its cover until it is recorded. */
export function buildManifest(row: ExportRow, present: (file: string) => boolean): PostManifest {
  const isReel = row.format === "reel";
  return {
    id: row.id,
    scheduled_at: row.scheduled_at.toISOString(),
    scheduled_local: toWarsawLocal(row.scheduled_at),
    format: row.format,
    platforms: row.platforms,
    caption: row.caption,
    caption_short: row.caption_short,
    hashtags: row.hashtags,
    hashtags_short: row.hashtags_short,
    files: expectedFiles(row).filter(present),
    topic: row.topic,
    series: row.series,
    production: row.production?.kind ?? null,
    needs_recording: isReel && row.production?.kind === "voice",
    sound: isReel ? { name: row.sound_name, bpm: row.sound_bpm } : null,
  };
}
