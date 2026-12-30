"use client";

import Script from "next/script";
import { useEffect } from "react";
import { CLARITY_ID } from "./config";
import { useConsent } from "./consent";

/**
 * Microsoft Clarity (session recordings, heatmaps), only after consent like GA4. Consent API v2 is required
 * for visits from the EEA. Clarity masks form fields by default.
 */
export function Clarity({ nonce }: { nonce?: string }) {
  const consent = useConsent();

  useEffect(() => {
    // Withdrawn mid-visit: Clarity deletes its cookies and stops recording.
    if (consent === "denied") window.clarity?.("consent", false);
  }, [consent]);

  if (!CLARITY_ID || consent !== "granted") return null;
  return (
    // Not id="clarity": an element with that id becomes window.clarity and the snippet thinks it already runs.
    <Script id="ms-clarity-init" strategy="lazyOnload" nonce={nonce}>
      {`(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
})(window,document,"clarity","script","${CLARITY_ID}");
window.clarity('consentv2',{ad_Storage:'denied',analytics_Storage:'granted'});`}
    </Script>
  );
}
