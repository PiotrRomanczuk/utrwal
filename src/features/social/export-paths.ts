/**
 * Folder layout of the upload package (scripts/social-export.tsx and video/scripts/render-plan.ts --out):
 * <out>/<YYYY-MM-DD-HHMM>-<format>-<topic slug>/ with slides 01.png…, a reel's reel.mp4 + cover.png and manifest.json.
 * Plain functions only: the Remotion package imports this file too.
 */
export const REEL_FILE = "reel.mp4";
export const COVER_FILE = "cover.png";
export const MANIFEST_FILE = "manifest.json";

export function slug(text: string): string {
  return text
    .toLowerCase()
    .replace(/ł/g, "l")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40)
    .replace(/-$/, "");
}

/** `local` is Warsaw wall-clock time "YYYY-MM-DDTHH:MM". */
export function postFolder(local: string, format: string, topic: string): string {
  return `${local.slice(0, 10)}-${local.slice(11, 13)}${local.slice(14, 16)}-${format}-${slug(topic)}`;
}

/** Slide file names in carousel order: 01.png, 02.png, …; a reel's single slide is its cover. */
export function slideFiles(format: string, count: number): string[] {
  if (format === "reel") return [COVER_FILE];
  return Array.from({ length: count }, (_, index) => `${String(index + 1).padStart(2, "0")}.png`);
}
