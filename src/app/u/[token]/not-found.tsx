import { headers } from "next/headers";
import { MissingPage } from "@/features/student/missing-page";

/** notFound() from a student page (e.g. a lesson that is not published): the link itself is fine. */
export default async function StudentNotFound() {
  const requestHeaders = await headers();
  return <MissingPage pathname={requestHeaders.get("x-pathname")} />;
}
