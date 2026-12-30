import { site } from "@/config/site";

/**
 * Structured data, rendered as a single `application/ld+json` block.
 *
 * `JSON.stringify` output is injected with `dangerouslySetInnerHTML` because
 * React would otherwise escape the quotes and produce invalid JSON-LD. That is
 * safe here only because every caller passes data we construct ourselves from
 * our own database — never user input. If that ever stops being true, the
 * `<` escaping below is the only thing standing between this and an injected
 * `</script>`, so keep it.
 */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}

/** Stable @id for the business, so other nodes can reference one entity. */
export const ORGANISATION_ID = `${site.url}/#organisation`;

/**
 * The business itself.
 *
 * `TravelAgency` is a `LocalBusiness`, which is what makes it useful: it is
 * the entity Google's knowledge panel and the local pack both read. This is
 * deliberately the first schema on the site — see SEO.md §4.1, where the
 * reasoning (and why `TouristTrip` is *not* here) is set out.
 */
export function organisationSchema(): Record<string, unknown> {
  // `sameAs` is deliberately absent. It is meant to list the business's own
  // profiles, and `site.social` currently points at instagram.com and
  // youtube.com themselves rather than at any account — asserting those as
  // the same entity as this business would simply be false. Add it here once
  // the real profile URLs are in `site.social`.
  return {
    "@context": "https://schema.org",
    "@type": "TravelAgency",
    "@id": ORGANISATION_ID,
    name: site.name,
    url: site.url,
    description: site.description,
    image: `${site.url}/icon.png`,
    logo: `${site.url}/icon.png`,
    priceRange: "₹₹",
    areaServed: {
      "@type": "Place",
      name: "Northeast India",
    },
    address: {
      "@type": "PostalAddress",
      addressLocality: "Guwahati",
      addressRegion: "Assam",
      addressCountry: "IN",
    },
  };
}

export type Crumb = { name: string; path: string };

/**
 * Breadcrumb trail. Earns a real trail in the results page, and unlike most
 * markup it is almost impossible to get wrong — the positions just have to be
 * 1-based and in order.
 */
export function breadcrumbSchema(crumbs: Crumb[]): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [{ name: "Home", path: "/" }, ...crumbs].map(
      (crumb, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: crumb.name,
        item: `${site.url}${crumb.path === "/" ? "" : crumb.path}`,
      }),
    ),
  };
}
