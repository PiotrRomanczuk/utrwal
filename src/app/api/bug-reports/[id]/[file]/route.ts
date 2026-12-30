import { and, eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { z } from "zod";
import { db } from "@/db/client";
import { bugReportImages } from "@/db/schema-bug-reports";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/session";

const FILE = /^([1-9])$/;
const notFound = () => new Response("Not found", { status: 404 });

/** /api/bug-reports/<report id>/<n> — screenshot n of a report, for the logged-in teacher only. */
export async function GET(_request: Request, { params }: RouteContext<"/api/bug-reports/[id]/[file]">) {
  if (!(await verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value))) return notFound();
  const { id, file } = await params;
  const match = FILE.exec(file);
  if (!match || !z.uuid().safeParse(id).success) return notFound();

  const [image] = await db
    .select({ mime: bugReportImages.mime, bytes: bugReportImages.bytes })
    .from(bugReportImages)
    .where(and(eq(bugReportImages.reportId, id), eq(bugReportImages.position, Number(match[1]))));
  if (!image) return notFound();

  return new Response(new Uint8Array(image.bytes), {
    headers: {
      "Content-Type": image.mime,
      "Cache-Control": "private, max-age=86400",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex",
    },
  });
}
