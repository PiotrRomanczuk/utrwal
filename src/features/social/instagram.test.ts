import { describe, expect, it } from "vitest";
import { classify, InstagramError, publishToInstagram, type Fetch } from "./instagram";

const config = { baseUrl: "https://graph.test/v24.0", igUserId: "IG1", accessToken: "secret-token" };

/** Records calls and answers like the Graph API: ids for creates, FINISHED for status, a permalink. */
function fakeGraph(overrides: (url: string, body: URLSearchParams | null) => object | null = () => null) {
  const calls: Array<{ url: string; params: Record<string, string> }> = [];
  let next = 0;
  const fetchFn: Fetch = async (url, init) => {
    const body = init?.body instanceof URLSearchParams ? init.body : null;
    const params = Object.fromEntries((body ?? new URL(url).searchParams).entries());
    calls.push({ url: url.split("?")[0], params });
    const custom = overrides(url, body);
    if (custom) return new Response(JSON.stringify(custom), { status: "error" in custom ? 400 : 200 });
    if (params.fields === "status_code") return Response.json({ status_code: "FINISHED" });
    if (params.fields === "permalink") return Response.json({ permalink: "https://instagram.com/p/x" });
    next += 1;
    return Response.json({ id: `C${next}` });
  };
  return { calls, fetchFn };
}

describe("instagram publishing", () => {
  it("publishes a carousel: one container per image, a carousel container, then media_publish", async () => {
    const graph = fakeGraph();
    const result = await publishToInstagram(config, ["https://s/1.png", "https://s/2.png"], "Opis", { fetchFn: graph.fetchFn, pollMs: 0 });
    const posts = graph.calls.filter((call) => !call.params.fields);
    expect(posts.map((call) => call.url.replace(config.baseUrl, ""))).toEqual(["/IG1/media", "/IG1/media", "/IG1/media", "/IG1/media_publish"]);
    expect(posts[0].params).toMatchObject({ image_url: "https://s/1.png", is_carousel_item: "true" });
    expect(posts[2].params).toMatchObject({ media_type: "CAROUSEL", children: "C1,C2", caption: "Opis" });
    expect(posts[3].params).toMatchObject({ creation_id: "C3" });
    expect(result).toEqual({ id: "C4", permalink: "https://instagram.com/p/x" });
  });

  it("publishes a single image with its caption", async () => {
    const graph = fakeGraph();
    await publishToInstagram(config, ["https://s/1.png"], "Opis", { fetchFn: graph.fetchFn, pollMs: 0 });
    expect(graph.calls[0].params).toMatchObject({ image_url: "https://s/1.png", caption: "Opis" });
    expect(graph.calls[0].params.is_carousel_item).toBeUndefined();
  });

  it("turns Graph errors into retryable, auth or fatal", async () => {
    const graph = fakeGraph(() => ({ error: { message: "Invalid OAuth access token", code: 190 } }));
    const failure = await publishToInstagram(config, ["https://s/1.png"], "x", { fetchFn: graph.fetchFn, pollMs: 0 }).catch((error: unknown) => error);
    expect(failure).toBeInstanceOf(InstagramError);
    expect((failure as InstagramError).kind).toBe("auth");
    expect(classify(429)).toBe("retryable");
    expect(classify(400, 9007)).toBe("retryable");
    expect(classify(400, 100)).toBe("fatal");
  });

  it("refuses more than 10 images before calling the API", async () => {
    const graph = fakeGraph();
    const urls = Array.from({ length: 11 }, (_, index) => `https://s/${index}.png`);
    await expect(publishToInstagram(config, urls, "x", { fetchFn: graph.fetchFn })).rejects.toThrow("Od 1 do 10");
    expect(graph.calls).toHaveLength(0);
  });
});
