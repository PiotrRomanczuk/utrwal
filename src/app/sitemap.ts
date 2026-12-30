import type { MetadataRoute } from "next";
import { PUBLIC_PAGES } from "@/features/landing/seo";
import { site } from "@/features/landing/site";

/** Only public pages; student links and the teacher panel are never listed. */
export default function sitemap(): MetadataRoute.Sitemap {
  return Object.values(PUBLIC_PAGES).map((page) => ({
    url: page.path === "/" ? site.url : `${site.url}${page.path}`,
    lastModified: page.updated,
  }));
}
