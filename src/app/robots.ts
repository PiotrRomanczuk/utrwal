import type { MetadataRoute } from "next";
import { site } from "@/features/landing/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/u/", "/teacher"] },
    sitemap: `${site.url}/sitemap.xml`,
  };
}
