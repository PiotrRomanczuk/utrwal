import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { type FrameProps, SlideFrame } from "./slide-frame";
import { SLIDE_FONTS } from "./slide-fonts";
import { slideSize } from "./slide-tokens";

const FONT_DIR = join(process.cwd(), "src/features/social/fonts");

type LoadedFont = { name: string; data: Buffer; weight: 400 | 500 | 600 | 800; style: "normal" };
let fontCache: Promise<LoadedFont[]> | null = null;

export function loadSlideFonts(dir = FONT_DIR): Promise<LoadedFont[]> {
  fontCache ??= Promise.all(SLIDE_FONTS.map(async (font) => ({ name: font.name, data: await readFile(join(dir, font.file)), weight: font.weight, style: "normal" as const })));
  return fontCache;
}

/** One slide as a PNG: 1080×1350 for feed posts, 1080×1920 for the first frame of a reel. */
export async function renderSlide(props: FrameProps, headers: Record<string, string>): Promise<ImageResponse> {
  const size = slideSize(props.format);
  return new ImageResponse(<SlideFrame {...props} />, { width: size.width, height: size.height, fonts: await loadSlideFonts(), headers });
}
