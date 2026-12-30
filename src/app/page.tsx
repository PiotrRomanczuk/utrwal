import type { Metadata } from "next";
import { HomeHero } from "@/features/home/hero";
import { Mistakes } from "@/features/home/mistakes";
import { Offer } from "@/features/home/offer";
import { AboutShort, ForParent, SocialStrip, SubscribeSection } from "@/features/home/sections";
import { JsonLd } from "@/components/ui/json-ld";
import { SiteFooter } from "@/features/landing/footer";
import { SiteHeader } from "@/features/landing/header";
import { MobileCta } from "@/features/landing/mobile-cta";
import { GamesList } from "@/features/landing/sections";
import { organizationSchema, personSchema, websiteSchema } from "@/features/landing/schema";
import { PUBLIC_PAGES, publicMetadata } from "@/features/landing/seo";
import { TEST_HREF } from "@/features/landing/site";

// The landing page is indexable; student and teacher pages stay noindex.
export const metadata: Metadata = publicMetadata(PUBLIC_PAGES.home);

export default function HomePage() {
  return (
    <>
      <JsonLd data={organizationSchema()} />
      <JsonLd data={personSchema()} />
      <JsonLd data={websiteSchema()} />
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-16 px-5 py-12 md:py-16">
        <HomeHero />
        <SocialStrip />
        <Offer />
        <Mistakes />
        <GamesList id="gry" title="Zagraj" intro="Każda gra działa na słówkach z dwóch przykładowych lekcji. Kliknij i graj, bez konta." />
        <SubscribeSection />
        <ForParent />
        <AboutShort />
      </main>
      <SiteFooter />
      <MobileCta cta={{ href: TEST_HREF, label: "Sprawdź swój poziom · 3 min" }} />
    </>
  );
}
