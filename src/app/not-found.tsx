import { headers } from "next/headers";
import { MissingPage } from "@/features/student/missing-page";

/** Unknown URLs and dead student links (the student layout's notFound() lands here). */
export default async function NotFound() {
  const requestHeaders = await headers();
  return <MissingPage pathname={requestHeaders.get("x-pathname")} />;
}
