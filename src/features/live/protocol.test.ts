import { describe, expect, it } from "vitest";
import { liveBatch, MAX_BATCH_BYTES } from "./protocol";

describe("live protocol", () => {
  it("accepts a batch of known events", () => {
    const parsed = liveBatch.safeParse({
      events: [
        { type: "hello" },
        { type: "pointer", x: 12, y: 40 },
        { type: "scroll", x: 0, y: 300 },
        { type: "input", field: "Odpowiedź", value: "deterred" },
        { type: "audio", text: "heart rate", isSlow: false },
        { type: "snapshot", path: "/u/abc/lekcje/1", html: "<html></html>", width: 390, height: 844, scrollX: 0, scrollY: 0 },
      ],
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects unknown event types, free-form fields and oversized batches", () => {
    expect(liveBatch.safeParse({ events: [{ type: "eval", code: "x" }] }).success).toBe(false);
    expect(liveBatch.safeParse({ events: [{ type: "pointer", x: "12", y: 1 }] }).success).toBe(false);
    expect(liveBatch.safeParse({ events: [{ type: "input", field: "a", value: "x".repeat(301) }] }).success).toBe(false);
    expect(liveBatch.safeParse({ events: [{ type: "audio", text: "", isSlow: false }] }).success).toBe(false);
    expect(liveBatch.safeParse({ events: [{ type: "audio", text: "edible" }] }).success).toBe(false);
    expect(liveBatch.safeParse({ events: Array.from({ length: 61 }, () => ({ type: "hello" })) }).success).toBe(false);
  });

  it("allows at most one snapshot per batch", () => {
    const snapshot = { type: "snapshot", path: "/u/t", html: "<html></html>", width: 390, height: 844, scrollX: 0, scrollY: 0 };
    expect(liveBatch.safeParse({ events: [snapshot] }).success).toBe(true);
    expect(liveBatch.safeParse({ events: [snapshot, { type: "hello" }, snapshot] }).success).toBe(false);
  });

  it("fits the largest allowed snapshot of quotes and Polish letters in the body limit", () => {
    const html = "\"ą".repeat(300_000);
    const batch = { events: [{ type: "snapshot", path: "/u/t", html, width: 390, height: 844, scrollX: 0, scrollY: 0 }] };
    expect(liveBatch.safeParse(batch).success).toBe(true);
    expect(new TextEncoder().encode(JSON.stringify(batch)).length).toBeLessThanOrEqual(MAX_BATCH_BYTES);
  });
});
