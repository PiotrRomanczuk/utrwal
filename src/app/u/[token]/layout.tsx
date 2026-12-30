import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { getStudentByToken } from "@/db/queries/student";
import { SessionStart, TrackingProvider } from "@/features/events/tracking";
import { StudentMirror } from "@/features/live/student-mirror";
import { ReportButton } from "@/features/bug-reports/report-button";
import { DemoBanner } from "@/features/student/demo-banner";
import { isDemoToken } from "@/lib/demo";
import { PAGE_COLOR } from "@/lib/theme-color";

export async function generateMetadata({ params }: LayoutProps<"/u/[token]">): Promise<Metadata> {
  const { token } = await params;
  return {
    manifest: `/u/${token}/manifest.webmanifest`,
    appleWebApp: { capable: true, title: "Angielski", statusBarStyle: "default" },
    icons: { apple: "/icons/apple-touch-icon.png" },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: PAGE_COLOR.light },
    { media: "(prefers-color-scheme: dark)", color: PAGE_COLOR.dark },
  ],
};

export default async function StudentLayout({ children, params }: LayoutProps<"/u/[token]">) {
  const { token } = await params;
  const student = await getStudentByToken(token);
  if (!student) notFound();
  return (
    <TrackingProvider token={token}>
      {/* clip: a flashcard flying off the edge must not make the page scroll sideways. */}
      <div className="flex min-h-full flex-1 flex-col overflow-x-clip">
        {isDemoToken(token) ? <DemoBanner /> : <StudentMirror token={token} />}
        <SessionStart />
        {children}
        {isDemoToken(token) ? null : (
          <>
            {/* Room to scroll the last card above the floating report button. */}
            <div aria-hidden className="h-16 flex-none" />
            <ReportButton token={token} />
          </>
        )}
      </div>
    </TrackingProvider>
  );
}
