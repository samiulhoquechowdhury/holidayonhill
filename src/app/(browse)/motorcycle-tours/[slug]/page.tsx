import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  DetailLayout,
  DetailSections,
  IncludesGrid,
} from "@/components/layout/DetailLayout";
import { SectionShell } from "@/components/layout/SectionShell";
import { SectionHeader } from "@/components/layout/SectionHeader";
import { Reveal } from "@/components/layout/Reveal";
import { BookingWidget } from "@/components/booking/BookingWidget";
import { ItineraryTimeline } from "@/components/booking/ItineraryTimeline";
import { MotoCard } from "@/components/cards/ResultCard";
import { Eyebrow } from "@/components/primitives/Eyebrow";
import {
  getMotorcycleTourBySlug,
  getMotorcycleTours,
  getRelatedMotorcycleTours,
} from "@/lib/content-db";

import { getDestinationName } from "@/content/destinations";
import { JsonLd, breadcrumbSchema } from "@/components/seo/JsonLd";

export async function generateStaticParams() {
  return (await getMotorcycleTours()).map((tour) => ({ slug: tour.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const tour = await getMotorcycleTourBySlug(slug);
  if (!tour) return {};
  return {
    alternates: { canonical: `/motorcycle-tours/${slug}` },
    title: tour.title,
    description: tour.intro.slice(0, 155),
  };
}

const DIFFICULTY_LABEL = {
  moderate: "Moderate",
  challenging: "Challenging",
  expert: "Expert only",
} as const;

export default async function MotorcycleTourDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const tour = await getMotorcycleTourBySlug(slug);
  if (!tour) notFound();

  const related = await getRelatedMotorcycleTours(slug, 4);

  return (
    <>
      <JsonLd
        data={breadcrumbSchema([
          { name: "Expeditions", path: "/motorcycle-tours" },
          { name: tour.title, path: `/motorcycle-tours/${slug}` },
        ])}
      />
      <DetailLayout
        seed={tour.slug}
        region={tour.region}
        eyebrow={`${tour.states.map(getDestinationName).join(" · ")} · ${tour.distanceKm.toLocaleString("en-IN")} km`}
        title={tour.title}
        strapline={tour.strapline}
        chips={[
          `${tour.nights} nights`,
          DIFFICULTY_LABEL[tour.difficulty],
          `Max ${tour.maxAltitude.toLocaleString("en-IN")} m`,
          `Max ${tour.groupSizeMax} riders`,
          `Starts ${tour.startsAt}`,
          ...(tour.requiresILP ? ["Permit included"] : []),
        ]}
        gallery={[
          { alt: tour.heroAlt, src: tour.image },
          {
            alt: `The support truck following the group on the ${tour.title} route`,
          },
          { alt: `${tour.highlights[0]} on the ${tour.title} route` },
        ]}
        panel={
          <BookingWidget
            title={tour.title}
            departures={tour.departures}
            /*
             * Expeditions are quoted on reply, so no figure is shown. The
             * band is still passed because the widget computes a party size
             * from it; `quoteOnRequest` is what withholds the money.
             */
            priceBands={[{ fromPax: 1, perPerson: tour.fromPrice }]}
            singleSupplement={0}
            quoteOnRequest
            maxPax={tour.groupSizeMax}
            productSlug={tour.slug}
            productKind="moto"
            requiresILP={tour.requiresILP}
          />
        }
      >
        <DetailSections
          sections={[
            {
              id: "overview",
              label: "Overview",
              content: (
                <div className="max-w-prose">
                  <p className="text-18 text-ink-soft">{tour.intro}</p>

                  <div className="mt-10 rounded-[var(--radius-card)] border border-[color-mix(in_srgb,var(--ember)_35%,transparent)] bg-[color-mix(in_srgb,var(--ember)_6%,transparent)] p-5">
                    <Eyebrow tone="ember">Riding experience needed</Eyebrow>
                    <p className="mt-3 text-16">{tour.ridingExperience}</p>
                  </div>

                  <Eyebrow className="mt-10 mb-4">What stands out</Eyebrow>
                  <ul className="flex flex-col gap-3">
                    {tour.highlights.map((highlight) => (
                      <li key={highlight} className="flex gap-3 text-16">
                        <span aria-hidden="true" className="text-ember">
                          —
                        </span>
                        {highlight}
                      </li>
                    ))}
                  </ul>
                </div>
              ),
            },
            {
              id: "route",
              label: "Route",
              content: <ItineraryTimeline days={tour.itinerary} />,
            },
            {
              id: "terrain",
              label: "Terrain and bikes",
              content: (
                <div className="grid gap-12 lg:grid-cols-2">
                  <div>
                    <Eyebrow className="mb-4">
                      What you will be riding on
                    </Eyebrow>
                    <ul className="flex flex-col gap-3">
                      {tour.terrain.map((item) => (
                        <li
                          key={item}
                          className="flex gap-3 text-16 text-ink-soft"
                        >
                          <span aria-hidden="true" className="text-ink-faint">
                            —
                          </span>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <Eyebrow className="mb-4">Bikes available</Eyebrow>
                    <ul className="flex flex-col gap-3">
                      {tour.bikes.map((bike) => (
                        <li
                          key={bike.name}
                          className="flex items-baseline justify-between gap-4 border-b border-[var(--ink-hairline)] pb-3"
                        >
                          <span className="text-16">
                            {bike.name}
                            <span className="u-label ml-2 text-ink-faint">
                              {bike.engineCc}cc
                            </span>
                          </span>
                          {/*
                           * No surcharge figures. The expedition is quoted
                           * as a whole and the bike is part of that quote;
                           * a "+₹12,000" here would be an itemised price on
                           * a page that shows no price to add it to.
                           */}
                        </li>
                      ))}
                    </ul>
                    <p className="mt-5 text-14 text-ink-soft">
                      Tell us which bike you want when you ask for a price.
                      Riding pillion instead of taking a bike costs less;
                      pillion places are limited by the number of bikes in the
                      group.
                    </p>
                  </div>
                </div>
              ),
            },
            {
              id: "support",
              label: "Support vehicle",
              content: (
                <>
                  <p className="max-w-prose text-18 text-ink-soft">
                    A pickup travels with the group for the whole route. This is
                    what is in it.
                  </p>
                  {/* A list, not chips — these are sentences. Chip is
                      whitespace-nowrap by design and overflows at 320px. */}
                  <ul className="mt-6 grid max-w-prose gap-3 sm:grid-cols-2">
                    {tour.supportVehicle.map((item) => (
                      <li key={item} className="flex gap-3 text-16">
                        <span aria-hidden="true" className="text-ember">
                          —
                        </span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </>
              ),
            },
            {
              id: "included",
              label: "What is included",
              content: (
                <IncludesGrid
                  includes={tour.includes}
                  excludes={tour.excludes}
                />
              ),
            },
          ]}
        />
      </DetailLayout>

      {related.length > 0 ? (
        <>
          <SectionShell tint="sand">
            <SectionHeader
              eyebrow="Also worth a look"
              title="Other expeditions on this ground"
              link={{ href: "/motorcycle-tours", label: "All expeditions" }}
              align="split"
            />
            <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
              {related.map((other, index) => (
                <li key={other.slug}>
                  <Reveal delay={index * 0.06}>
                    <MotoCard
                      tour={other}
                      sizes="(max-width: 640px) 100vw, 400px"
                    />
                  </Reveal>
                </li>
              ))}
            </ul>
          </SectionShell>
        </>
      ) : null}
    </>
  );
}
