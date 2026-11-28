import type { MetadataRoute } from "next";
import { siteOrigin } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // The dashboard is private and the API needs a key; neither belongs in search.
      disallow: ["/dashboard", "/api/"],
    },
    sitemap: `${siteOrigin()}/sitemap.xml`,
  };
}
