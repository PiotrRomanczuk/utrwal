import Link from "next/link";
import { CookieSettingsButton } from "@/features/analytics/cookie-settings-button";
import { CONTACT_MAIL, LESSONS_HREF, NAV, site } from "./site";

const link = "underline underline-offset-4";

/** Footer of the public pages. /potwierdz and /wypisz are not tracked, so they have no cookie settings to open. */
export function SiteFooter({ isTracked = true }: { isTracked?: boolean }) {
  return (
    <footer className="mx-auto mt-16 w-full max-w-4xl px-5 pb-28 md:pb-12">
      <div className="grid gap-6 border-t-2 border-ink pt-6 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <span className="font-display text-h3 font-bold">{site.teacherName}</span>
          <span className="text-small text-ink-2">Angielski z Piotrem: typowe błędy Polaków. Test poziomu, gry i czasowniki są darmowe.</span>
        </div>
        <div className="flex flex-col gap-1.5 text-small">
          <span className="label-mono">Kontakt</span>
          <a className={link} href={site.phoneHref}>
            {site.phoneDisplay}
          </a>
          <a className={link} href={CONTACT_MAIL}>
            {site.email}
          </a>
        </div>
        <nav aria-label="Stopka" className="flex flex-col gap-1.5 text-small">
          <span className="label-mono">Na stronie</span>
          {NAV.map((item) => (
            <Link key={item.href} className={link} href={item.href}>
              {item.label}
            </Link>
          ))}
          <Link className={link} href={LESSONS_HREF}>
            Lekcje indywidualne online
          </Link>
          <Link className={link} href="/polityka-prywatnosci">
            Polityka prywatności
          </Link>
          {isTracked ? <CookieSettingsButton /> : null}
        </nav>
      </div>
      <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-small text-ink-2">
        <a className={link} href={site.homepage}>
          romanczuk.online
        </a>
        <a className={link} href={site.guitarSite}>
          Lekcje gitary w Warszawie
        </a>
      </div>
    </footer>
  );
}
