import { z } from "zod";
import { deleteSubscriber } from "@/db/queries/subscribers";

/**
 * One-click unsubscribe from the mail client (RFC 8058: List-Unsubscribe-Post), for the
 * List-Unsubscribe header of future newsletters. Always 200, so a token cannot be probed.
 */
export async function POST(_request: Request, { params }: RouteContext<"/api/wypisz/[token]">) {
  const token = z.uuid().safeParse((await params).token);
  if (token.success) await deleteSubscriber(token.data);
  return new Response(null, { status: 200, headers: { "X-Robots-Tag": "noindex" } });
}
