import { cookies } from "next/headers";
import { z } from "zod";
import { liveHub } from "@/features/live/hub";
import type { TeacherMessage } from "@/features/live/protocol";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/session";

export const dynamic = "force-dynamic";

const KEEPALIVE_MS = 15_000;

/** Server-sent events for the teacher's live view of one student. Teacher session required. */
export async function GET(request: Request, { params }: RouteContext<"/api/live-watch/[id]">) {
  const cookieStore = await cookies();
  if (!(await verifySessionToken(cookieStore.get(SESSION_COOKIE)?.value))) {
    return new Response("unauthorized", { status: 401 });
  }
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return new Response("not found", { status: 404 });

  const encoder = new TextEncoder();
  let stop = () => undefined as void;
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const send = (message: TeacherMessage) => {
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(message)}\n\n`));
        } catch {
          stop();
        }
      };
      const unsubscribe = liveHub().subscribe(id, send);
      // Comments keep the Cloudflare tunnel from closing a quiet connection.
      const keepalive = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(`: ping\n\n`));
        } catch {
          stop();
        }
      }, KEEPALIVE_MS);
      stop = () => {
        clearInterval(keepalive);
        unsubscribe();
        try {
          controller.close();
        } catch {
          // already closed
        }
      };
      request.signal.addEventListener("abort", stop);
    },
    cancel() {
      stop();
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform", Connection: "keep-alive" },
  });
}
