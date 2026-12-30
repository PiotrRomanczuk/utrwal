import { PAGE_COLOR } from "@/lib/theme-color";

const ICONS = [
  { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
  { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
  { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
];

/**
 * Per-student web app manifest. Installed from any sub-page (e.g. the daily review),
 * the app still opens on the student's home page, and every sub-page stays inside it.
 */
export function studentManifest(token: string, firstName: string) {
  const home = `/u/${token}`;
  return {
    id: home,
    name: `Angielski · ${firstName}`,
    short_name: "Angielski",
    description: "Notatki z lekcji i ćwiczenia ze słówek.",
    lang: "pl",
    start_url: home,
    // No trailing slash on purpose: scope matching is a plain prefix check, and start_url must be in scope.
    scope: home,
    display: "standalone",
    background_color: PAGE_COLOR.light,
    theme_color: PAGE_COLOR.light,
    icons: ICONS,
  };
}
