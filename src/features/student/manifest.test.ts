import { describe, expect, it } from "vitest";
import { studentManifest } from "./manifest";

describe("studentManifest", () => {
  const manifest = studentManifest("abc123", "Gosia");

  it("always starts on the student's home page, never on the page it was installed from", () => {
    expect(manifest.start_url).toBe("/u/abc123");
    expect(manifest.id).toBe("/u/abc123");
  });

  it("keeps the home page and every sub-page inside the app's scope", () => {
    for (const path of ["/u/abc123", "/u/abc123/powtorka", "/u/abc123/cwiczenia/dyktando"]) {
      expect(path.startsWith(manifest.scope)).toBe(true);
    }
  });
});
