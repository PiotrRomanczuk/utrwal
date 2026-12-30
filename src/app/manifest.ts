import type { MetadataRoute } from "next";
import { PAGE_COLOR } from "@/lib/theme-color";

/** The public site; every student's installed app has its own manifest (src/features/student/manifest.ts). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Angielski z Piotrem",
    short_name: "Angielski",
    description: "Typowe błędy Polaków, test poziomu i gry ze słówkami.",
    lang: "pl",
    start_url: "/",
    display: "browser",
    background_color: PAGE_COLOR.light,
    theme_color: PAGE_COLOR.light,
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}
