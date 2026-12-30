import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { getStudentByToken } from "@/db/queries/student";
import { isDemoToken } from "@/lib/demo";

const STUDENT_PATH = /^\/u\/([^/?#]+)/;

/**
 * One "not found" for the whole site, chosen by the requested path (x-pathname, set in proxy.ts):
 * a dead secret link is the student's problem to report, a wrong page under a live link is not.
 */
export async function MissingPage({ pathname }: { pathname: string | null }) {
  const token = pathname?.match(STUDENT_PATH)?.[1] ?? null;
  const isLiveLink = token !== null && (isDemoToken(token) || (await getStudentByToken(token)) !== null);
  const isDeadLink = token !== null && !isLiveLink;

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-5 py-14">
      {isDeadLink ? (
        <EmptyState title="Ten link już nie działa" text="Poproś nauczyciela o nowy." />
      ) : (
        <EmptyState title="Nie ma takiej strony" text="Ten adres jest zły albo strona została przeniesiona.">
          <Link href={isLiveLink ? `/u/${token}` : "/"} className={buttonClass("secondary", "student")}>
            <ArrowLeft size={18} aria-hidden />
            {isLiveLink ? "Wróć na stronę główną" : "Strona główna"}
          </Link>
        </EmptyState>
      )}
    </main>
  );
}
