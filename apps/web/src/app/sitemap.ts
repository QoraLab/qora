import type { MetadataRoute } from "next";

export const dynamic = "force-static";

import { docHref, docPages } from "@/data/docs/pages";
import { siteConfig } from "@/lib/site";

/**
 * Generates `/sitemap.xml` - one entry per public route.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: siteConfig.url,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 1,
    },
    {
      url: `${siteConfig.url}/privacy-policy`,
      lastModified: new Date(),
      changeFrequency: "yearly",
      priority: 0.2,
    },
    {
      url: `${siteConfig.url}/terms-of-use`,
      lastModified: new Date(),
      changeFrequency: "yearly",
      priority: 0.2,
    },
    ...docPages.map((page) => ({
      url: `${siteConfig.url}${docHref(page.slug)}`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: page.slug === "overview" ? 0.8 : 0.6,
    })),
  ];
}
