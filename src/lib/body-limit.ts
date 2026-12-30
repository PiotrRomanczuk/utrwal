/**
 * Reads a request body up to `maxBytes` and refuses it with 413 as soon as it grows past that:
 * `request.json()` / `request.formData()` buffer the whole body, so a stranger's oversized (or
 * chunked, length-less) request would otherwise be held in memory first. A declared
 * `Content-Length` over the limit is refused before a single byte is read; a request without one
 * (chunked through the Cloudflare tunnel) is counted while it streams. Returns the bytes, or the
 * refusal `Response`.
 */
export async function readBodyWithLimit(request: Request, maxBytes: number, tooLargeMessage: string): Promise<Uint8Array<ArrayBuffer> | Response> {
  const tooLarge = () => Response.json({ error: tooLargeMessage }, { status: 413 });
  const declared = request.headers.get("content-length");
  if (declared !== null && /^\d+$/.test(declared) && Number(declared) > maxBytes) return tooLarge();
  if (!request.body) return new Uint8Array(0);

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => undefined);
      return tooLarge();
    }
    chunks.push(value);
  }
  const body = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
}
