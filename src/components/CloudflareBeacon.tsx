import Script from "next/script";

const TOKEN = process.env.NEXT_PUBLIC_CF_BEACON_TOKEN;

/**
 * Cloudflare Web Analytics: bez cookies i identyfikatorów, więc działa niezależnie od zgody
 * i liczy też osoby, które odrzuciły baner. Przy okazji mierzy Core Web Vitals z prawdziwych wizyt.
 */
export function CloudflareBeacon() {
  if (!TOKEN) return null;
  return (
    <Script
      src="https://static.cloudflareinsights.com/beacon.min.js"
      strategy="afterInteractive"
      data-cf-beacon={JSON.stringify({ token: TOKEN })}
    />
  );
}
