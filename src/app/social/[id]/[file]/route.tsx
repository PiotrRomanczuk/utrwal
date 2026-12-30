import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { z } from "zod";
import { db } from "@/db/client";
import { socialPosts } from "@/db/schema";
import { POST_FORMATS, POST_THEMES, slideInput } from "@/features/social/post-schema";
import { renderSlide } from "@/features/social/render";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/session";

const FILE = /^(\d{1,2})\.png$/;
const notFound = () => new Response("Not found", { status: 404 });

/**
 * /social/<post id>/<n>.png — slide n of a post. Approved and published posts are public (Instagram
 * fetches them by URL); drafts and rejected posts only for the logged-in teacher.
 */
export async function GET(_request: Request, { params }: RouteContext<"/social/[id]/[file]">) {
  const { id, file } = await params;
  const match = FILE.exec(file);
  if (!match || !z.uuid().safeParse(id).success) return notFound();
  const [post] = await db.select().from(socialPosts).where(eq(socialPosts.id, id));
  if (!post) return notFound();

  const isPublic = post.status === "approved" || post.status === "published";
  if (!isPublic && !(await verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value))) return notFound();

  const slides = z.array(slideInput).safeParse(post.slides);
  const position = Number(match[1]);
  if (!slides.success || position < 1 || position > slides.data.length) return notFound();

  const format = z.enum(POST_FORMATS).catch("carousel").parse(post.format);
  const theme = z.enum(POST_THEMES).catch("light").parse(post.theme);
  return renderSlide({ slide: slides.data[position - 1], position, total: slides.data.length, format, theme }, {
    "Cache-Control": isPublic ? "public, max-age=3600" : "private, no-store",
    "X-Robots-Tag": "noindex",
  });
}
