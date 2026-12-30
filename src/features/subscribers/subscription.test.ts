import { describe, expect, it } from "vitest";
import { parseSubscription } from "./subscription";

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries({ website: "", level: "", source: "placement", ...fields })) data.set(key, value);
  return data;
}

describe("parseSubscription", () => {
  it("trims and lower-cases the address and keeps the test level", () => {
    expect(parseSubscription(form({ email: "  Ola.K@Example.PL ", consent: "on", level: "A2" }))).toEqual({
      ok: true,
      value: { email: "ola.k@example.pl", level: "A2", source: "placement" },
    });
  });

  it("stores a beginner (no level) as null", () => {
    const result = parseSubscription(form({ email: "a@b.pl", consent: "on", source: "home" }));
    expect(result).toEqual({ ok: true, value: { email: "a@b.pl", level: null, source: "home" } });
  });

  it("needs a real address before anything else", () => {
    expect(parseSubscription(form({ email: "ola@", consent: "" }))).toEqual({ ok: false, error: "email" });
  });

  it("needs the consent box ticked", () => {
    expect(parseSubscription(form({ email: "a@b.pl" }))).toEqual({ ok: false, error: "consent" });
  });

  it("flags a filled hidden field as a bot", () => {
    expect(parseSubscription(form({ email: "a@b.pl", consent: "on", website: "http://spam" }))).toEqual({ ok: false, error: "bot" });
  });

  it("rejects a level the test does not give", () => {
    expect(parseSubscription(form({ email: "a@b.pl", consent: "on", level: "C2" }))).toEqual({ ok: false, error: "email" });
  });

  it("rejects a form it does not know", () => {
    expect(parseSubscription(form({ email: "a@b.pl", consent: "on", source: "popup" }))).toEqual({ ok: false, error: "email" });
  });
});
