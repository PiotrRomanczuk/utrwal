import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { postBatch } from "../src/features/social/post-schema";
import { SlideFrame } from "../src/features/social/slide-frame";
import { SLIDE_FONTS } from "../src/features/social/slide-fonts";
import { slideSize } from "../src/features/social/slide-tokens";

/**
 * Usage: npx tsx scripts/social-preview.tsx <posts.json> <out dir> [light|dark|both]
 * Renders every slide of every post to PNG without the database, for a look before importing.
 */
async function main() {
  const [file, outDir, themes = "both"] = process.argv.slice(2);
  if (!file || !outDir) {
    console.error("Usage: npx tsx scripts/social-preview.tsx <posts.json> <out dir> [light|dark|both]");
    process.exit(1);
  }
  const batch = postBatch.parse(JSON.parse(readFileSync(file, "utf8")));
  const fontDir = join(process.cwd(), "src/features/social/fonts");
  const fonts = SLIDE_FONTS.map((font) => ({ name: font.name, data: readFileSync(join(fontDir, font.file)), weight: font.weight, style: "normal" as const }));
  mkdirSync(outDir, { recursive: true });
  for (const theme of themes === "both" ? (["light", "dark"] as const) : ([themes] as Array<"light" | "dark">)) {
    for (const [postIndex, post] of batch.posts.entries()) {
      const size = slideSize(post.format);
      for (const [index, slide] of post.slides.entries()) {
        const image = new ImageResponse(<SlideFrame slide={slide} position={index + 1} total={post.slides.length} format={post.format} theme={theme} />, {
          width: size.width,
          height: size.height,
          fonts,
        });
        const name = `${String(postIndex + 1).padStart(2, "0")}-${post.format}-${theme}-${index + 1}-${slide.kind}.png`;
        writeFileSync(join(outDir, name), Buffer.from(await image.arrayBuffer()));
        console.log(name);
      }
    }
  }
}

main();
