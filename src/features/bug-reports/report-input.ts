import { z } from "zod";

export const MAX_IMAGES = 3;
export const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
export const MAX_DESCRIPTION = 2000;
/** Whole multipart body: three full-size images plus the text fields. */
export const MAX_BODY_BYTES = MAX_IMAGES * MAX_IMAGE_BYTES + 64 * 1024;

/** A student's secret link token travels in this header, so the reporter is known before the body is read. */
export const REPORTER_TOKEN_HEADER = "x-reporter-token";

export type ImageMime = "image/jpeg" | "image/png" | "image/webp";

const fields = z.object({
  description: z.string().trim().max(MAX_DESCRIPTION),
  pagePath: z.string().startsWith("/").max(500),
  viewport: z.string().max(40),
  userAgent: z.string().max(400),
});

export type ReportFields = z.infer<typeof fields>;

/** Student links carry the secret token; a report only needs to know which kind of page it was. */
export function sanitizePath(path: string): string {
  return path.replace(/^\/u\/[^/?#]+/, "/u/…").slice(0, 300);
}

/** Trust the file's first bytes, not the browser's claimed type. */
export function sniffImage(bytes: Uint8Array): ImageMime | null {
  const starts = (...sig: number[]) => sig.every((byte, i) => bytes[i] === byte);
  if (starts(0xff, 0xd8, 0xff)) return "image/jpeg";
  if (starts(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "image/png";
  if (starts(0x52, 0x49, 0x46, 0x46) && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return "image/webp";
  return null;
}

export type ParsedReport =
  | { ok: true; fields: ReportFields; images: Array<{ mime: ImageMime; bytes: Buffer }> }
  | { ok: false; error: string };

const text = (form: FormData, key: string) => {
  const value = form.get(key);
  return typeof value === "string" ? value : "";
};

/** A report needs at least a sentence or a screenshot; anything malformed is rejected whole. */
export async function parseReportForm(form: FormData): Promise<ParsedReport> {
  const parsed = fields.safeParse({
    description: text(form, "description"),
    pagePath: text(form, "pagePath"),
    viewport: text(form, "viewport"),
    userAgent: text(form, "userAgent").slice(0, 400),
  });
  if (!parsed.success) return { ok: false, error: "Nieprawidłowe dane zgłoszenia." };

  const files = form.getAll("images").filter((entry): entry is File => typeof entry !== "string");
  if (files.length > MAX_IMAGES) return { ok: false, error: `Najwyżej ${MAX_IMAGES} zrzuty ekranu.` };

  const images: Array<{ mime: ImageMime; bytes: Buffer }> = [];
  for (const file of files) {
    if (file.size > MAX_IMAGE_BYTES) return { ok: false, error: "Zrzut ekranu jest za duży." };
    const bytes = Buffer.from(await file.arrayBuffer());
    const mime = sniffImage(bytes);
    if (!mime) return { ok: false, error: "To nie wygląda na obrazek." };
    images.push({ mime, bytes });
  }

  if (!parsed.data.description && images.length === 0) return { ok: false, error: "Napisz, co się stało, albo dołącz zrzut ekranu." };
  return { ok: true, fields: { ...parsed.data, pagePath: sanitizePath(parsed.data.pagePath) }, images };
}
