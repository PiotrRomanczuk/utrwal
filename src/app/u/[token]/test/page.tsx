import Link from "next/link";
import { notFound } from "next/navigation";
import { buttonClass } from "@/components/ui/button";
import { getStudentByToken } from "@/db/queries/student";
import { publicStage } from "@/features/placement/bank";
import { PlacementTest } from "@/features/placement/ui/placement-test";
import { TestIntro } from "@/features/placement/ui/test-intro";
import { BackHeader } from "@/features/student/headers";
import { isDemoToken } from "@/lib/demo";

/** The same test on the secret link: the result becomes the student's grammar and vocabulary level. */
export default async function StudentPlacementPage({ params }: PageProps<"/u/[token]/test">) {
  const { token } = await params;
  const student = await getStudentByToken(token);
  if (!student) notFound();
  const home = `/u/${token}`;
  const isDemo = isDemoToken(token);
  return (
    <>
      <BackHeader href={home} label="Start" />
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-10 px-5 pb-14 pt-7">
        <PlacementTest
          token={token}
          firstStage={publicStage("A1")}
          intro={
            <TestIntro
              label={`${student.firstName} · test na start`}
              note={isDemo ? "Konto pokazowe: wynik nie jest zapisywany." : "Wynik zobaczy nauczyciel i dobierze do niego lekcje."}
            />
          }
          after={
            <div className="flex flex-wrap items-center gap-3">
              <Link href={home} className={buttonClass("primary", "student")}>
                Wróć na start
              </Link>
              <span className="text-small text-ink-2">
                {isDemo ? "Na koncie pokazowym nic się nie zapisuje." : "Zapisane. Nauczyciel widzi wynik w panelu."}
              </span>
            </div>
          }
        />
      </main>
    </>
  );
}
