import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { generateJson, measureSpeed, type ChatStats } from "./ollama";
import { readChatStream } from "./ollama-stream";

const target = { host: "http://ollama.test", model: "test-model" };

function ndjson(chunks: unknown[], splitAt = 7): ReadableStream<Uint8Array> {
  const text = chunks.map((chunk) => JSON.stringify(chunk)).join("\n");
  const encoder = new TextEncoder();
  // Split mid-line on purpose: real streams cut JSON lines anywhere.
  const parts = [text.slice(0, splitAt), text.slice(splitAt)];
  return new ReadableStream({
    start(controller) {
      parts.forEach((part) => controller.enqueue(encoder.encode(part)));
      controller.close();
    },
  });
}

afterEach(() => vi.unstubAllGlobals());

describe("readChatStream", () => {
  it("joins content, counts thinking and keeps the final token stats", async () => {
    const stats = await readChatStream(
      ndjson([
        { message: { thinking: "hmm, " } },
        { message: { thinking: "ok", content: '{"a":' } },
        { message: { content: "1}" }, done: true, eval_count: 40, eval_duration: 2e9 },
      ]),
    );
    expect(stats).toEqual({ content: '{"a":1}', thinkingChars: 7, evalTokens: 40, evalSeconds: 2 });
  });

  it("throws on an error chunk", async () => {
    await expect(readChatStream(ndjson([{ error: "model not found" }], 3))).rejects.toThrow("Ollama: model not found");
  });
});

describe("generateJson with think + stream", () => {
  it("sends think/stream/keep_alive and reports stats", async () => {
    const bodies: Array<Record<string, unknown>> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
        bodies.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
        return new Response(ndjson([{ message: { thinking: "x", content: '{"word":"go"}' }, eval_count: 10, eval_duration: 1e9 }]));
      }),
    );
    const seen: ChatStats[] = [];
    const result = await generateJson("p", { ...target, schema: {}, parse: z.object({ word: z.string() }), think: true, stream: true, keepAlive: "5m", onStats: (s) => seen.push(s) });
    expect(result.value).toEqual({ word: "go" });
    expect(bodies[0]).toMatchObject({ think: true, stream: true, keep_alive: "5m" });
    expect(seen[0]).toMatchObject({ evalTokens: 10, evalSeconds: 1, thinkingChars: 1 });
  });
});

describe("measureSpeed", () => {
  it("computes tok/s from eval stats", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ eval_count: 60, eval_duration: 2e9 }))));
    expect(await measureSpeed(target)).toBe(30);
  });

  it("is 0 when the host is down", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("ECONNREFUSED"); }));
    expect(await measureSpeed(target)).toBe(0);
  });
});
