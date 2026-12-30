"use client";

import Script from "next/script";
import { useEffect } from "react";
import { GA_ID } from "./config";
import { useConsent } from "./consent";
import { track } from "./track";

/** Links worth counting on every public page, handled by one listener. */
function trackClick(event: MouseEvent) {
  const link = (event.target as Element | null)?.closest("a");
  const href = link?.getAttribute("href") ?? "";
  if (href.startsWith("tel:")) track("phone_click");
  else if (href.startsWith("sms:")) track("lesson_inquiry", { channel: "sms" });
  else if (href.startsWith("mailto:")) track("lesson_inquiry", { channel: "mail" });
  else if (href === "/test-poziomu" || href.endsWith("#zapis")) track("cta_click", { label: link?.textContent?.trim() ?? "" });
}

/**
 * GA4 with Consent Mode v2: loaded only after "Akceptuję", ads signals stay denied (this site runs no ads).
 * The inline init is injected in the browser, after hydration, so it carries the request nonce from the server.
 */
export function GoogleAnalytics({ nonce }: { nonce?: string }) {
  const consent = useConsent();
  const isEnabled = Boolean(GA_ID) && consent === "granted";

  useEffect(() => {
    // Withdrawn mid-visit: gtag stays in memory but stops writing cookies.
    if (consent === "denied") window.gtag?.("consent", "update", { analytics_storage: "denied" });
  }, [consent]);

  useEffect(() => {
    if (!isEnabled) return;
    document.addEventListener("click", trackClick);
    return () => document.removeEventListener("click", trackClick);
  }, [isEnabled]);

  if (!isEnabled) return null;
  return (
    <>
      <Script id="ga-consent" strategy="afterInteractive" nonce={nonce}>
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}window.gtag=gtag;
gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied'});
gtag('consent','update',{analytics_storage:'granted'});
gtag('js',new Date());gtag('config','${GA_ID}');`}
      </Script>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
    </>
  );
}
