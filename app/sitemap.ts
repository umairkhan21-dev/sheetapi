import type { MetadataRoute } from "next";
import { siteOrigin } from "@/lib/site";

const PUBLIC_PATHS = ["/", "/pricing", "/docs", "/register", "/login", "/privacy", "/terms"];

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = siteOrigin();

  return PUBLIC_PATHS.map((path) => ({
    url: `${origin}${path === "/" ? "" : path}`,
    changeFrequency: path === "/docs" ? "weekly" : "monthly",
    priority: path === "/" ? 1 : 0.6,
  }));
}
