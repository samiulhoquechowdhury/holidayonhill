import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/layout/PageHero";
import { SectionShell } from "@/components/layout/SectionShell";
import { SectionHeader } from "@/components/layout/SectionHeader";
import { Reveal } from "@/components/layout/Reveal";
import { Eyebrow } from "@/components/primitives/Eyebrow";
import { Chip } from "@/components/primitives/Chip";
import { LuxeButtonLink } from "@/components/primitives/LuxeButton";
import { Price } from "@/components/currency/Price";
import { JsonLd, breadcrumbSchema } from "@/components/seo/JsonLd";
import {
  getCampsites,
  getCampsiteBySlug,
  getDestinationBySlug,
} from "@/lib/content-db";

export async function generateStaticParams() {
  const sites = await getCampsites();
  return sites.map((site) => ({ slug: site.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const site = await getCampsiteBySlug(slug);
  if (!site) return { title: "Campsite" };
  return {
    alternates: { canonical: `/campsites/${slug}` },
    title: site.name,
    description: site.strapline,
  };
}

/**
 * One campsite.
 *
 * ## The order is the order somebody decides in
 *
 * Where it is, what the ground is, how you get to it, what is there, what is
 * not, and when. Everything that would stop a trip is above everything that
 * would sell one — the access paragraph and the `bring` list are the two
 * things a reader cannot find out any other way, and burying them under a
 * gallery would be the normal mistake.
 *
 * ## No booking widget
 *
 * These are not sold on their own. A campsite goes onto a night of an
 * itinerary, which is why the one call to action is the planner. A "book
 * this" button would be a control with nothing behind it.
 */
export default async function CampsitePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const site = await getCampsiteBySlug(slug);
  if (!site) notFound();

  const destination = await getDestinationBySlug(site.state);
  const stateName = destination?.name ?? site.state;
  const needsPermit = destination?.requiresILP ?? false;

  const gallery = site.images?.length
    ? site.images
    : site.image
      ? [site.image]
      : [];

  return (
    <>
      <JsonLd
        data={breadcrumbSchema([
          { name: "Campsites", path: "/campsites" },
          { name: site.name, path: `/campsites/${slug}` },
        ])}
      />
      <PageHero
        eyebrow={`${site.locality} · ${stateName}`}
        title={site.name}
        intro={site.strapline}
        tint="sand"
        /*
         * The destination's own `region`, not the state slug. They differ by
         * one — `arunachal-pradesh` against `arunachal` — and that row
         * already holds the mapping, so taking it from there beats a second
         * lookup table that would have to be kept in step.
         */
        region={destination?.region}
      />

      <SectionShell tint="paper">
        <div className="grid gap-12 lg:grid-cols-[1.1fr_1fr] lg:gap-20">
          <Reveal>
            {site.intro ? (
              <p className="text-22 text-ink-soft">{site.intro}</p>
            ) : null}

            {site.access ? (
              <>
                <Eyebrow className="mt-12">Getting there</Eyebrow>
                <p className="mt-4 max-w-prose text-16 text-ink-soft">
                  {site.access}
                </p>
                {site.nearestTown ? (
                  <p className="mt-3 text-14 text-ink-faint">
                    Nearest town: {site.nearestTown}
                  </p>
                ) : null}
              </>
            ) : null}

            <dl className="mt-12 grid grid-cols-2 gap-8 border-t border-[var(--ink-hairline)] pt-10 sm:grid-cols-3">
              <Fact label="Ground" value={site.ground} />
              {site.altitude ? (
                <Fact
                  label="Altitude"
                  value={`${site.altitude.toLocaleString("en-IN")} m`}
                />
              ) : null}
              {site.maxTents ? (
                <Fact label="Tents" value={`Up to ${site.maxTents}`} />
              ) : null}
            </dl>
          </Reveal>

          <Reveal delay={0.08}>
            <div className="rounded-[var(--radius-card)] border border-[var(--ink-hairline)] p-7">
              <Eyebrow tone="sage">What is there</Eyebrow>
              {site.facilities.length === 0 ? (
                <p className="mt-4 text-16 text-ink-soft">
                  Nothing. This is bare ground — there is no water on site, no
                  toilet and no shelter, and you should plan as though nothing
                  will be.
                </p>
              ) : (
                <ul className="mt-4 flex flex-col gap-3 text-16 text-ink-soft">
                  {site.facilities.map((item) => (
                    <li key={item} className="flex gap-3">
                      <span aria-hidden="true" className="text-sage-ink">
                        —
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
              )}

              {site.bring.length > 0 ? (
                <>
                  <Eyebrow className="mt-10">Bring</Eyebrow>
                  <ul className="mt-4 flex flex-col gap-3 text-16 text-ink-soft">
                    {site.bring.map((item) => (
                      <li key={item} className="flex gap-3">
                        <span aria-hidden="true" className="text-ember">
                          —
                        </span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}

              <div className="mt-10 flex flex-wrap items-baseline gap-x-4 gap-y-2 border-t border-[var(--ink-hairline)] pt-6">
                <span className="u-label text-ink-faint">Per night</span>
                <span className="u-num font-display text-22">
                  {site.fromPrice === null ? (
                    "Ask us"
                  ) : (
                    <Price rupees={site.fromPrice} />
                  )}
                </span>
              </div>

              {needsPermit ? (
                <p className="mt-6 text-14 text-ink-soft">
                  {stateName} needs an Inner Line Permit.{" "}
                  <Link href="/ilp" className="u-link">
                    We handle it
                  </Link>{" "}
                  at no charge for anyone travelling with us.
                </p>
              ) : null}
            </div>
          </Reveal>
        </div>
      </SectionShell>

      {site.bestMonths.length > 0 ? (
        <SectionShell tint="shell">
          <SectionHeader
            eyebrow="When"
            title="Months this works"
            intro="Outside these the weather, the road or the park's own season is usually the thing that decides, not the ground."
            align="split"
          />
          <ul className="mt-10 flex flex-wrap gap-2">
            {site.bestMonths.map((month) => (
              <li key={month}>
                <Chip>{month}</Chip>
              </li>
            ))}
          </ul>
        </SectionShell>
      ) : null}

      {gallery.length > 0 ? (
        <SectionShell tint="paper">
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {gallery.map((src, index) => (
              <li
                key={src}
                className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius-media)]"
              >
                <Image
                  src={src}
                  alt={
                    index === 0
                      ? site.heroAlt || `${site.name} campsite`
                      : `${site.name}, ${index + 1}`
                  }
                  fill
                  sizes="(max-width: 640px) 100vw, 380px"
                  className="object-cover"
                />
              </li>
            ))}
          </ul>
        </SectionShell>
      ) : null}

      <SectionShell tint="sand">
        <div className="max-w-xl">
          <h2 className="font-display text-36 leading-[var(--leading-display)]">
            Camping here is part of a trip
          </h2>
          <p className="mt-5 text-18 text-ink-soft">
            We do not let these out on their own. A night here goes onto an
            itinerary with the transport, the permits and the day either side of
            it already worked out.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <LuxeButtonLink
              href={`/destinations?state=${site.state}#plan`}
              size="lg"
            >
              Plan a trip to {stateName}
            </LuxeButtonLink>
            <LuxeButtonLink href="/campsites" variant="ghost" size="lg">
              All campsites
            </LuxeButtonLink>
          </div>
        </div>
      </SectionShell>
    </>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="u-label text-ink-faint">{label}</dt>
      <dd className="mt-1.5 text-16">{value}</dd>
    </div>
  );
}
