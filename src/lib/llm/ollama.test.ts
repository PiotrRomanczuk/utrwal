import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { chatRequestBody, generateJson, isOllamaUp, ollamaTarget } from "./ollama";

const parse = z.object({ word: z.string(), example: z.string() });
const schema = { type: "object", required: ["word", "example"] };
const target = { host: "http://ollama.test", model: "test-model" };

/** Each call answers with the next content; records every request body. */
function mockOllama(answers: string[]) {
  const bodies: Array<Record<string, unknown>> = [];
  const fetchMock = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
    bodies.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
    const content = answers.shift() ?? "";
    return new Response(JSON.stringify({ message: { content } }), { status: 200 });
  });
  vi.stubGlobal("fetch", fetchMock);
  return { bodies, fetchMock };
}

afterEach(() => vi.unstubAllGlobals());

describe("generateJson", () => {
  it("returns the value on the first valid answer and unloads the model after each call", async () => {
    const { bodies } = mockOllama([JSON.stringify({ word: "budget", example: "A tight budget." })]);
    const result = await generateJson("prompt", { ...target, schema, parse });
    expect(result).toEqual({ value: { word: "budget", example: "A tight budget." }, issues: [], attempts: 1 });
    expect(bodies[0]).toMatchObject({ model: "test-model", keep_alive: 0, think: false, stream: false, format: schema });
    expect(bodies[0].messages).toEqual([{ role: "user", content: "prompt" }]);
  });

  it("feeds schema and check violations back and succeeds on a later attempt", async () => {
    const { bodies } = mockOllama([
      JSON.stringify({ word: "budget" }),
      JSON.stringify({ word: "budget", example: "No match here." }),
      JSON.stringify({ word: "budget", example: "The budget is tight." }),
    ]);
    const log: string[] = [];
    const check = (value: { word: string; example: string }) => (value.example.includes(value.word) ? [] : ["example nie zawiera słowa"]);
    const result = await generateJson("prompt", { ...target, schema, parse, check, log: (line) => log.push(line) });
    expect(result.value).toEqual({ word: "budget", example: "The budget is tight." });
    expect(result.attempts).toBe(3);
    expect(log).toEqual(["próba 1: 1 naruszeń (example: Invalid input: expected string, received undefined)", "próba 2: 1 naruszeń (example nie zawiera słowa)"]);
    const lastMessages = bodies[2].messages as Array<{ role: string; content: string }>;
    expect(lastMessages).toHaveLength(5);
    expect(lastMessages[4]).toEqual({ role: "user", content: "Fix these problems and return the whole answer again:\n- example nie zawiera słowa" });
  });

  it("asks for plain JSON when the answer does not parse and gives up after the attempts", async () => {
    const { bodies, fetchMock } = mockOllama(["not json", "{", "still not"]);
    const result = await generateJson("prompt", { ...target, schema, parse, attempts: 3 });
    expect(result).toEqual({ value: null, issues: ["Odpowiedź nie jest poprawnym JSON"], attempts: 3 });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    const messages = bodies[1].messages as Array<{ role: string; content: string }>;
    expect(messages[2]).toEqual({ role: "user", content: "Return only valid JSON for the schema." });
  });

  it("throws on transport errors instead of retrying", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("boom", { status: 500 })));
    await expect(generateJson("prompt", { ...target, schema, parse })).rejects.toThrow("Ollama 500: boom");
  });
});

describe("ollamaTarget", () => {
  it("prefers explicit values, then the environment, then the LAN defaults", () => {
    vi.stubEnv("OLLAMA_HOST", "http://env.test");
    vi.stubEnv("OLLAMA_MODEL", "env-model");
    expect(ollamaTarget()).toEqual({ host: "http://env.test", model: "env-model" });
    expect(ollamaTarget({ model: "cli-model" })).toEqual({ host: "http://env.test", model: "cli-model" });
    vi.unstubAllEnvs();
    expect(ollamaTarget()).toEqual({ host: "http://127.0.0.1:11434", model: "qwen3.5:9b" });
  });
});

describe("chatRequestBody", () => {
  it("passes context and prediction limits through to Ollama options", () => {
    const body = chatRequestBody({ ...target, schema, parse, numCtx: 16384, numPredict: 2000, temperature: 0.2 }, []);
    expect(body.options).toEqual({ temperature: 0.2, num_ctx: 16384, num_predict: 2000 });
  });
});

describe("isOllamaUp", () => {
  it("is false when the host does not answer", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("ECONNREFUSED"); }));
    expect(await isOllamaUp(target)).toBe(false);
  });

  it("is true on a 200 from /api/version", async () => {
    const fetchMock = vi.fn(async () => new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    expect(await isOllamaUp(target)).toBe(true);
    expect(String((fetchMock.mock.calls as unknown[][])[0]?.[0])).toBe("http://ollama.test/api/version");
  });
});
