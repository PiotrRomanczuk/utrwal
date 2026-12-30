"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { buttonClass } from "@/components/ui/button";
import { onConsentBannerOpen, setConsent, useConsent } from "./consent";

/** Both choices look the same; on phones the banner sits above the sticky action bar. */
export function CookieBanner() {
  const consent = useConsent();
  const [isReopened, setReopened] = useState(false);

  useEffect(() => onConsentBannerOpen(() => setReopened(true)), []);

  // useConsent() gives "denied" on the server, so the banner appears only after hydration.
  if (consent !== null && !isReopened) return null;

  const choose = (value: "granted" | "denied") => {
    setConsent(value);
    setReopened(false);
  };

  return (
    <div
      role="dialog"
      aria-label="Zgoda na cookies"
      className="fixed inset-x-3 bottom-[88px] z-50 flex flex-col gap-3 rounded-lg border-[1.5px] border-ink bg-surface p-5 shadow-lg md:right-auto md:bottom-6 md:left-6 md:w-[400px]"
    >
      <p className="text-small text-pretty">
        Używam plików cookies do statystyk strony (Google Analytics, nagrania sesji w Microsoft Clarity bez treści formularzy). Możesz je zaakceptować lub
        odrzucić: strona działa tak samo. Strony uczniów nie mają żadnych statystyk.
      </p>
      <div className="grid grid-cols-2 gap-2.5">
        <button type="button" className={buttonClass("secondary", "panel")} onClick={() => choose("granted")}>
          Akceptuję
        </button>
        <button type="button" className={buttonClass("secondary", "panel")} onClick={() => choose("denied")}>
          Odrzucam
        </button>
      </div>
      <Link href="/polityka-prywatnosci" className="text-small underline underline-offset-4">
        Polityka prywatności
      </Link>
    </div>
  );
}
