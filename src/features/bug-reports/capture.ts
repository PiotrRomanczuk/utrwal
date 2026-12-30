/** Longest side of any image we upload; a phone screenshot stays readable well below its native size. */
const MAX_SIDE = 1600;
const QUALITY = 0.82;

/** Marks UI that must not appear in the screenshot (the button and the dialog themselves). */
export const IGNORE_ATTR = "data-bug-report-ui";

/** What the person sees right now: the viewport, not the whole page. Null when the browser can't. */
export async function captureViewport(): Promise<Blob | null> {
  try {
    const { domToBlob } = await import("modern-screenshot");
    const width = document.documentElement.clientWidth;
    const height = window.innerHeight;
    const scale = Math.min(window.devicePixelRatio || 1, 2, MAX_SIDE / Math.max(width, height));
    return await domToBlob(document.body, {
      width,
      height,
      scale,
      type: "image/jpeg",
      quality: QUALITY,
      backgroundColor: getComputedStyle(document.body).backgroundColor,
      style: { transform: `translate(${-window.scrollX}px, ${-window.scrollY}px)` },
      filter: (node) => !(node instanceof Element && node.hasAttribute(IGNORE_ATTR)),
      timeout: 8000,
    });
  } catch {
    return null;
  }
}

/** Gallery screenshots are often 3–8 MB PNGs; re-encode them as a smaller JPEG before upload. */
export async function shrinkImage(file: File): Promise<Blob | null> {
  try {
    const bitmap = await createImageBitmap(file);
    const ratio = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * ratio);
    canvas.height = Math.round(bitmap.height * ratio);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", QUALITY));
  } catch {
    return null;
  }
}

export function describeViewport(): string {
  return `${window.innerWidth}×${window.innerHeight} @${Math.round((window.devicePixelRatio || 1) * 10) / 10}x`;
}
