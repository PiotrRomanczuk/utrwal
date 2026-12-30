import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const publish = vi.fn();
const getStudentByToken = vi.fn();

vi.mock("@/db/queries/student", () => ({ getStudentByToken: (...args: unknown[]) => getStudentByToken(...args) }));
vi.mock("@/features/live/hub", () => ({ liveHub: () => ({ publish: (...args: unknown[]) => publish(...args) }) }));

import { MAX_BATCH_BYTES } from "@/features/live/protocol";
import { POST } from "./route";

const snapshot = { type: "snapshot", path: "/u/t", html: "<html></html>", width: 390, height: 844, scrollX: 0, scrollY: 0 };
const context = { params: Promise.resolve({ token: "real-student-token" }) };

function post(payload: unknown, headers: Record<string, string> = {}) {
  const body = JSON.stringify(payload);
  const request = new NextRequest("http://localhost/api/live/real-student-token", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body,
  });
  return { request, json: vi.spyOn(request, "json") };
}

describe("POST /api/live/[token] body limits", () => {
  beforeEach(() => {
    publish.mockReset().mockReturnValue(false);
    getStudentByToken.mockReset().mockResolvedValue({ id: "s1" });
  });

  it("accepts a stream without a declared length when it is under the limit", async () => {
    const { request } = post({ events: [{ type: "pointer", x: 1, y: 2 }] });
    expect(request.headers.get("content-length")).toBeNull();
    expect((await POST(request, context)).status).toBe(200);
    expect(publish).toHaveBeenCalledTimes(1);
  });

  it("answers 413 for a stream without a length that grows past 1 MB, and stops reading it", async () => {
    let pulls = 0;
    const chunk = new Uint8Array(256 * 1024);
    const body = new ReadableStream<Uint8Array>({
      pull(controller) {
        pulls += 1;
        controller.enqueue(chunk);
        if (pulls > 100) controller.close();
      },
    });
    const request = new NextRequest("http://localhost/api/live/real-student-token", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
      duplex: "half",
    } as ConstructorParameters<typeof NextRequest>[1]);
    expect((await POST(request, context)).status).toBe(413);
    expect(pulls).toBeLessThan(100);
    expect(publish).not.toHaveBeenCalled();
  });

  it("answers 404 for an unknown token without reading a stream that has no declared length", async () => {
    getStudentByToken.mockResolvedValue(null);
    let pulls = 0;
    const body = new ReadableStream<Uint8Array>({
      pull(controller) {
        pulls += 1;
        controller.enqueue(new Uint8Array(256 * 1024));
        if (pulls > 100) controller.close();
      },
    });
    const request = new NextRequest("http://localhost/api/live/unknown-token", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
      duplex: "half",
    } as ConstructorParameters<typeof NextRequest>[1]);
    expect((await POST(request, { params: Promise.resolve({ token: "unknown-token" }) })).status).toBe(404);
    expect(pulls).toBeLessThanOrEqual(1);
    expect(publish).not.toHaveBeenCalled();
  });

  it("answers 413 for a declared length above 1 MB without reading the body", async () => {
    const { request, json } = post({ events: [{ type: "hello" }] }, { "content-length": String(MAX_BATCH_BYTES + 1) });
    expect((await POST(request, context)).status).toBe(413);
    expect(json).not.toHaveBeenCalled();
    expect(publish).not.toHaveBeenCalled();
  });

  it("answers 400 for a batch with two snapshots", async () => {
    const payload = { events: [snapshot, snapshot] };
    const { request } = post(payload, { "content-length": String(Buffer.byteLength(JSON.stringify(payload))) });
    expect((await POST(request, context)).status).toBe(400);
    expect(publish).not.toHaveBeenCalled();
  });

  it("accepts a batch with one snapshot", async () => {
    const payload = { events: [snapshot, { type: "pointer", x: 1, y: 2 }] };
    const { request } = post(payload, { "content-length": String(Buffer.byteLength(JSON.stringify(payload))) });
    const response = await POST(request, context);
    expect(response.status).toBe(200);
    expect(publish).toHaveBeenCalledWith("s1", payload.events);
  });
});
