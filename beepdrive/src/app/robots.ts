import type { MetadataRoute } from "next";
import { site } from "@/config/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      /* A confirmation carries a reference in its URL and must not be indexed. */
      disallow: ["/booked/"],
    },
    sitemap: `${site.url}/sitemap.xml`,
  };
}
