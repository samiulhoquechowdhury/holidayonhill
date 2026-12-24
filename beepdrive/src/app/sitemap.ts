import type { MetadataRoute } from "next";
import { site } from "@/config/site";
import { getFleet } from "@/lib/fleet";

/**
 * Every page worth indexing.
 *
 * The fleet is read live rather than listed by hand, so a bike added in the
 * admin is in the sitemap at the next crawl without anybody remembering. If
 * the API is unreachable the static pages still ship — a sitemap missing the
 * fleet is worse than one that is complete, and far better than a 500 that
 * makes the crawler drop the file entirely.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const fixed: MetadataRoute.Sitemap = [
    {
      url: `${site.url}/`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${site.url}/fleet`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${site.url}/how-it-works`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${site.url}/places`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${site.url}/terms`,
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${site.url}/contact`,
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.5,
    },
  ];

  const result = await getFleet();
  if (!result.ok) return fixed;

  return [
    ...fixed,
    ...result.data.map((bike) => ({
      url: `${site.url}/fleet/${bike.slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
