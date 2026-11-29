import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

const base = siteUrl();

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${base}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/sign-up`, changeFrequency: "yearly", priority: 0.3 },
  ];
}
