import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

const base = siteUrl();

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: ["/", "/e/"], disallow: ["/api/", "/edit/", "/library"] }],
    sitemap: `${base}/sitemap.xml`,
  };
}
