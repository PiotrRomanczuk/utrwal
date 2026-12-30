import type { Metadata } from "next";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { JsonLd } from "@/components/ui/json-ld";
import { SiteFooter } from "@/features/landing/footer";
import { breadcrumbSchema } from "@/features/landing/schema";
import { PUBLIC_PAGES, publicMetadata } from "@/features/landing/seo";
import { SiteHeader } from "@/features/landing/header";
import { ShareButton } from "@/features/home/share-button";
import { LESSONS_HREF, TEST_HREF } from "@/features/landing/site";
import { publicStage } from "@/features/placement/bank";
import { TestIntro } from "@/features/placement/ui/test-intro";
import { PlacementTest } from "@/features/placement/ui/placement-test";
import { DEMO_HREF } from "@/lib/demo";

export const metadata: Metadata = publicMetadata(PUBLIC_PAGES.test);

/** Public test: the result is not saved; only an e-mail the visitor chooses to leave is. */
export default function PublicPlacementPage() {
  return (
    <>
      <JsonLd data={breadcrumbSchema(PUBLIC_PAGES.test)} />
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-12 px-5 py-12">
        <PlacementTest
          token={null}
          firstStage={publicStage("A1")}
          hasSubscribe
          intro={<TestIntro label="Darmowy test · bez logowania" note="Wynik nie jest nigdzie zapisywany." />}
          after={
            <div className="flex flex-col gap-3">
              <h3 className="section-title text-h3">Co dalej?</h3>
              <div className="flex flex-wrap gap-3">
                <ShareButton label="Wyślij test znajomym" path={TEST_HREF} text="Test poziomu z angielskiego w 3 minuty, sprawdź swój:" statDetail="result" variant="primary" />
                <Link href={DEMO_HREF} className={buttonClass("secondary", "student")}>
                  Zagraj w gry
                </Link>
                <Link href={TEST_HREF} className={buttonClass("secondary", "student")}>
                  Zrób test jeszcze raz
                </Link>
                <Link href={LESSONS_HREF} className={buttonClass("text", "student")}>
                  Lekcje indywidualne
                </Link>
              </div>
            </div>
          }
        />
      </main>
      <SiteFooter />
    </>
  );
}
