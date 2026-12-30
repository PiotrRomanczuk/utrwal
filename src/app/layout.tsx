import type { Metadata } from "next";
import { headers } from "next/headers";
import { Atkinson_Hyperlegible_Next, Bricolage_Grotesque, IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import "./globals.css";
import { PublicTrackers } from "@/features/analytics/public-trackers";
import { site } from "@/features/landing/site";

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin", "latin-ext"],
  weight: ["500", "700", "800"],
});

const plexSans = IBM_Plex_Sans({
  variable: "--font-plex-sans",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600"],
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500"],
});

// Matura task text: designed for low-vision and dyslexic readers.
const atkinson = Atkinson_Hyperlegible_Next({
  variable: "--font-atkinson",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "600"],
  // next/font has no fallback metrics for this family yet.
  adjustFontFallback: false,
});

// Fallback for when Search Console or Bing cannot be verified with a DNS record.
const googleVerification = process.env.NEXT_PUBLIC_GSC_VERIFICATION;
const bingVerification = process.env.NEXT_PUBLIC_BING_VERIFICATION;

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    template: "%s | Lesson Notes",
    default: "Lesson Notes",
  },
  description: "Notatki z lekcji angielskiego i ćwiczenia.",
  // Student pages hold children's learning notes; nothing here should be indexed.
  robots: { index: false, follow: false },
  verification: {
    ...(googleVerification ? { google: googleVerification } : {}),
    ...(bingVerification ? { other: { "msvalidate.01": bingVerification } } : {}),
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Set by src/proxy.ts for the CSP; this makes every page render per request, which a nonce needs anyway.
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html lang="pl" className={`${bricolage.variable} ${plexSans.variable} ${plexMono.variable} ${atkinson.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        {children}
        <PublicTrackers nonce={nonce} />
      </body>
    </html>
  );
}
