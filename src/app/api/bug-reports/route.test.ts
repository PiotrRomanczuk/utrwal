import { beforeEach, describe, expect, it, vi } from "vitest";

const resolveReporter = vi.fn();
const saveReport = vi.fn();

vi.mock("@/features/bug-reports/save-report", () => ({
  resolveReporter: (token: string) => resolveReporter(token),
  isThrottled: () => false,
  saveReport: (...args: unknown[]) => saveReport(...args),
}));

import { MAX_BODY_BYTES, REPORTER_TOKEN_HEADER } from "@/features/bug-reports/report-input";
import { POST } from "./route";

function reportRequest(headers: Record<string, string>) {
  const form = new FormData();
  form.set("description", "coś nie działa");
  form.set("pagePath", "/u/abc");
  form.set("viewport", "390x844");
  form.set("userAgent", "vitest");
  const request = new Request("http://localhost/api/bug-reports", { method: "POST", headers, body: form });
  return { request, formData: vi.spyOn(request, "formData") };
}

describe("POST /api/bug-reports body limits", () => {
  beforeEach(() => {
    resolveReporter.mockReset();
    saveReport.mockReset();
  });

  it("reads a body that declares no length (chunked through the tunnel) up to the limit", async () => {
    resolveReporter.mockResolvedValue({ kind: "student", studentId: "s1" });
    saveReport.mockResolvedValue("r1");
    const { request } = reportRequest({ [REPORTER_TOKEN_HEADER]: "good" });
    expect(request.headers.get("content-length")).toBeNull();
    const response = await POST(request);
    expect(response.status).toBe(201);
    expect(saveReport).toHaveBeenCalledTimes(1);
  });

  it("answers 413 for a stream without a length that grows past the limit, and stops reading it", async () => {
    resolveReporter.mockResolvedValue({ kind: "student", studentId: "s1" });
    let pulls = 0;
    const chunk = new Uint8Array(1024 * 1024);
    const body = new ReadableStream<Uint8Array>({
      pull(controller) {
        pulls += 1;
        controller.enqueue(chunk);
        if (pulls > 100) controller.close();
      },
    });
    const request = new Request("http://localhost/api/bug-reports", {
      method: "POST",
      headers: { [REPORTER_TOKEN_HEADER]: "good", "content-type": "multipart/form-data; boundary=x" },
      body,
      duplex: "half",
    } as RequestInit);
    const response = await POST(request);
    expect(response.status).toBe(413);
    expect(pulls).toBeLessThan(100);
    expect(saveReport).not.toHaveBeenCalled();
  });

  it("answers 413 when the declared length is over the limit", async () => {
    const { request, formData } = reportRequest({ "content-length": String(MAX_BODY_BYTES + 1), [REPORTER_TOKEN_HEADER]: "good" });
    const response = await POST(request);
    expect(response.status).toBe(413);
    expect(formData).not.toHaveBeenCalled();
  });

  it("answers 401 for an unknown token and never reads the body", async () => {
    resolveReporter.mockResolvedValue(null);
    const { request, formData } = reportRequest({ "content-length": "500", [REPORTER_TOKEN_HEADER]: "bad" });
    const response = await POST(request);
    expect(response.status).toBe(401);
    expect(resolveReporter).toHaveBeenCalledWith("bad");
    expect(formData).not.toHaveBeenCalled();
    expect(saveReport).not.toHaveBeenCalled();
  });

  it("saves a report from a known reporter whose token is in the header", async () => {
    resolveReporter.mockResolvedValue({ kind: "student", studentId: "s1" });
    saveReport.mockResolvedValue("r1");
    const { request } = reportRequest({ "content-length": "500", [REPORTER_TOKEN_HEADER]: "good" });
    const response = await POST(request);
    expect(response.status).toBe(201);
    expect(resolveReporter).toHaveBeenCalledWith("good");
    expect(saveReport).toHaveBeenCalledTimes(1);
  });
});
