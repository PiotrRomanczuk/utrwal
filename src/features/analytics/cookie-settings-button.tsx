"use client";

import { NEEDS_CONSENT } from "./config";
import { openConsentBanner } from "./consent";

export function CookieSettingsButton() {
  if (!NEEDS_CONSENT) return null;
  return (
    <button type="button" onClick={openConsentBanner} className="cursor-pointer text-left underline underline-offset-4">
      Ustawienia cookies
    </button>
  );
}
