import { NextResponse, type NextRequest } from "next/server";
import { getStudentByToken } from "@/db/queries/student";
import { liveHub } from "@/features/live/hub";
import { liveBatch, MAX_BATCH_BYTES } from "@/features/live/protocol";
import { readBodyWithLimit } from "@/lib/body-limit";
import { isDemoToken } from "@/lib/demo";

function parseJson(body: Uint8Array): unknown {
  try {
    return JSON.parse(new TextDecoder().decode(body));
  } catch {
    return null;
  }
}

export const dynamic = "force-dynamic";

/**
 * A student page reports what is on screen. The secret link is the only credential, checked (like the
 * declared length) before any of the body is read, and the demo student is never relayed. The reply
 * tells the page whether to keep streaming (a teacher is watching) or to go back to a slow heartbeat.
 */
export async function POST(request: NextRequest, { params }: RouteContext<"/api/live/[token]">) {
  const { token } = await params;
  if (isDemoToken(token)) return NextResponse.json({ watching: false });
  if (Number(request.headers.get("content-length")) > MAX_BATCH_BYTES) {
    return NextResponse.json({ error: "Paczka jest za duża." }, { status: 413 });
  }
  const student = await getStudentByToken(token);
  if (!student) return NextResponse.json({ error: "unknown link" }, { status: 404 });
  const body = await readBodyWithLimit(request, MAX_BATCH_BYTES, "Paczka jest za duża.");
  if (body instanceof Response) return body;

  const parsed = liveBatch.safeParse(parseJson(body));
  if (!parsed.success) return NextResponse.json({ error: "bad batch" }, { status: 400 });

  const watching = liveHub().publish(student.id, parsed.data.events);
  return NextResponse.json({ watching });
}
