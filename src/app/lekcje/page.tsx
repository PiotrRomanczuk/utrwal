import type { Metadata } from "next";
import { About } from "@/features/landing/about";
import { Faq, Reviews } from "@/features/landing/faq";
import { JsonLd } from "@/components/ui/json-ld";
import { SiteFooter } from "@/features/landing/footer";
import { breadcrumbSchema } from "@/features/landing/schema";
import { PUBLIC_PAGES, publicMetadata } from "@/features/landing/seo";
import { SiteHeader } from "@/features/landing/header";
import { Hero } from "@/features/landing/hero";
import { MobileCta } from "@/features/landing/mobile-cta";
import { Audience, Pricing } from "@/features/landing/offer";
import { DemoInvite, ForParents, GamesList, HowItWorks, PlacementInvite } from "@/features/landing/sections";
import { Signup } from "@/features/landing/signup";
import { LESSONS_NAV, SIGNUP_CTA, site } from "@/features/landing/site";

// Paid 1:1 lessons: a page of their own since the home page became the social-media hub.
export const metadata: Metadata = publicMetadata(PUBLIC_PAGES.lessons);

export default function LessonsPage() {
  return (
    <>
      <JsonLd data={breadcrumbSchema(PUBLIC_PAGES.lessons)} />
      <SiteHeader nav={LESSONS_NAV} cta={SIGNUP_CTA} tagline="lekcje 1:1 online" />
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-16 px-5 py-12 md:py-16">
        <Hero />
        <Audience />
        <HowItWorks />
        <DemoInvite />
        <PlacementInvite />
        <GamesList />
        <Pricing />
        <About />
        <Reviews />
        <ForParents />
        <Faq />
        <Signup />
      </main>
      <SiteFooter />
      <MobileCta
        cta={{ href: SIGNUP_CTA.href, label: `Zapisz się · ${site.price} zł / ${site.lessonMinutes} min` }}
        phone={{ href: site.phoneHref, display: site.phoneDisplay }}
      />
    </>
  );
}
