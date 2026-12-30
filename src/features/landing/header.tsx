import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { NAV, TEST_CTA, type Cta, type NavItem } from "./site";

type Props = { nav?: NavItem[]; cta?: Cta; tagline?: string };

/** Top bar of the public pages. Section links show from tablet width; the button always does. */
export function SiteHeader({ nav = NAV, cta = TEST_CTA, tagline = "angielski w 15 sekund" }: Props) {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-4xl items-center gap-5 px-5 py-2.5">
        <Link href="/" className="flex flex-col leading-tight">
          <span className="font-display text-h3 font-extrabold">Angielski z Piotrem</span>
          <span className="label-mono">{tagline}</span>
        </Link>
        <nav aria-label="Sekcje strony" className="ml-auto hidden items-center gap-4 text-small font-medium md:flex">
          {nav.map((item) => (
            <Link key={item.href} href={item.href} className="hover:underline hover:underline-offset-4">
              {item.label}
            </Link>
          ))}
        </nav>
        <Link href={cta.href} className={buttonClass("primary", "panel", "ml-auto text-small md:ml-0")}>
          {cta.label}
        </Link>
      </div>
    </header>
  );
}
