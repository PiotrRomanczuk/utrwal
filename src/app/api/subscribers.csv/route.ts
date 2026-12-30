import { cookies } from "next/headers";
import { listSubscribers } from "@/db/queries/subscribers";
import { site } from "@/features/landing/site";
import { subscribersCsv } from "@/features/subscribers/csv";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/session";

/** /api/subscribers.csv — the mailing list for the logged-in teacher only. */
export async function GET() {
  if (!(await verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value))) return new Response("Not found", { status: 404 });
  const day = new Date().toISOString().slice(0, 10);
  return new Response(subscribersCsv(await listSubscribers(), site.url), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="lista-mailowa-${day}.csv"`,
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
