import { describe, expect, it } from "vitest";
import { MAX_IMAGE_BYTES, parseReportForm, sanitizePath, sniffImage } from "./report-input";

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]);
const WEBP = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]);

function form(entries: Record<string, string>, files: Uint8Array<ArrayBuffer>[] = []): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries({ pagePath: "/teacher", viewport: "390×844", userAgent: "UA", ...entries })) data.set(key, value);
  for (const bytes of files) data.append("images", new File([bytes], "shot.png", { type: "image/png" }));
  return data;
}

describe("sanitizePath", () => {
  it("hides the secret token of a student link", () => {
    expect(sanitizePath("/u/abc123XYZ/cwiczenia/match?lekcja=1")).toBe("/u/…/cwiczenia/match?lekcja=1");
    expect(sanitizePath("/u/abc123XYZ")).toBe("/u/…");
  });

  it("leaves other pages alone", () => {
    expect(sanitizePath("/teacher/students/1")).toBe("/teacher/students/1");
  });
});

describe("sniffImage", () => {
  it("recognises jpeg, png and webp by their first bytes", () => {
    expect(sniffImage(JPEG)).toBe("image/jpeg");
    expect(sniffImage(PNG)).toBe("image/png");
    expect(sniffImage(WEBP)).toBe("image/webp");
  });

  it("rejects anything else, whatever its name says", () => {
    expect(sniffImage(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
  });
});

describe("parseReportForm", () => {
  it("accepts a description without screenshots and strips the token from the path", async () => {
    const result = await parseReportForm(form({ description: "  Nie widać par  ", pagePath: "/u/secret/cwiczenia" }));
    expect(result).toMatchObject({ ok: true, fields: { description: "Nie widać par", pagePath: "/u/…/cwiczenia" }, images: [] });
  });

  it("accepts a screenshot without a description", async () => {
    const result = await parseReportForm(form({}, [PNG]));
    expect(result.ok && result.images.map((image) => image.mime)).toEqual(["image/png"]);
  });

  it("rejects an empty report", async () => {
    expect(await parseReportForm(form({ description: "   " }))).toMatchObject({ ok: false });
  });

  it("rejects more than three screenshots, non-images and oversized files", async () => {
    expect(await parseReportForm(form({}, [PNG, PNG, PNG, PNG]))).toMatchObject({ ok: false });
    expect(await parseReportForm(form({}, [new TextEncoder().encode("hello")]))).toMatchObject({ ok: false });
    const huge = new Uint8Array(MAX_IMAGE_BYTES + 1);
    huge.set(JPEG);
    expect(await parseReportForm(form({}, [huge]))).toMatchObject({ ok: false });
  });

  it("rejects a path that is not a page of this site", async () => {
    expect(await parseReportForm(form({ description: "x", pagePath: "https://evil.example" }))).toMatchObject({ ok: false });
  });
});
