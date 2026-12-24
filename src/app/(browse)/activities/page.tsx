import type { Metadata } from "next";
import Link from "next/link";
import { SectionShell } from "@/components/layout/SectionShell";
import { Rise } from "@/components/motion/Rise";
import { Accent } from "@/components/primitives/Accent";
import { Eyebrow } from "@/components/primitives/Eyebrow";
import { LuxeButtonLink } from "@/components/primitives/LuxeButton";
import { Media } from "@/components/primitives/Media";
import { ActivityBrowser } from "@/components/activities/ActivityBrowser";
import { getActivities, getActivityRange } from "@/lib/content-db";
import { ACTIVITY_CATEGORIES } from "@/content/activities";
import { activityShots } from "@/config/showcase";
import { Price } from "@/components/currency/Price";

export const metadata: Metadata = {
  alternates: { canonical: "/activities" },
  title: "Things to do around Guwahati",
  description:
    "Eleven half-days and evenings within reach of Guwahati — a sunset cruise on the Brahmaputra, rhino at Pobitora, the silk village at Sualkuchi, the market food walk. Priced per person, transport and guide included.",
};

/**
 * Things to do around Guwahati.
 *
 * Rebuilt around one complaint: a reader could not tell what this page *was*.
 * Three things were wrong and all three were structural.
 *
 *  - **The first screen showed no product.** A full viewport went to one
 *    headline and three lines of copy, with the right half of the page empty,
 *    so the first activity sat below the fold. The masthead is now half the
 *    height and carries the most-booked thing beside it, so the page
 *    demonstrates itself before it describes itself.
 *  - **It never said how any of it worked.** Whether these were bookable,
 *    what the price covered, whether you needed a trip to go on one — all of
 *    it lived on the detail pages. Three lines under the headline now answer
 *    that, because a visitor who has to click to find out what a page sells
 *    usually does not click.
 *  - **It was organised by taxonomy rather than by decision.** Grouping ran
 *    water / wildlife / heritage / craft / food, which is how a curator
 *    thinks. Nobody stands in a lobby at eight in the morning in a heritage
 *    mood; they think "I have until two". Grouping is by time needed now, and
 *    category travels on each card as a coloured chip so the mood is still
 *    answerable.
 *
 * The comparison table under the bands exists because eleven items across
 * three sections still cannot be held in the head at once. Duration, distance
 * and price on one line, sortable by eye, is the fastest way to answer "which
 * of these fits" — and it is the only view that shows all eleven at once.
 */
export default async function ActivitiesPage() {
  const range = await getActivityRange();
  const all = await getActivities();
  /* Four different photographs for the masthead: featured first. */
  const mosaic = [
    ...all.filter((a) => a.featured),
    ...all.filter((a) => !a.featured),
  ]
    .filter(
      (a, i, list) =>
        list.findIndex(
          (b) =>
            (b.image ?? activityShots[b.slug]) ===
            (a.image ?? activityShots[a.slug]),
        ) === i,
    )
    .slice(0, 4);

  return (
    <>
      {/* --- Masthead: what this is, and one of them ------------------- */}
      <SectionShell
        tint="paper"
        width="wide"
        spacing="flush"
        className="pt-[calc(var(--header-h)+3rem)] pb-14 lg:pt-[calc(var(--header-h)+4.5rem)] lg:pb-20"
      >
        <div className="grid gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:items-end lg:gap-16">
          <div>
            <Eyebrow rule>
              {range.count} things to do · all within a day of Guwahati
            </Eyebrow>
            <h1 className="mt-7 max-w-2xl text-48 lg:text-88">
              Half a day in Guwahati, <Accent>well</Accent> spent
            </h1>

            {/*
             * How it works, in three lines and above the fold. This is the
             * part that was missing: the page listed eleven things without
             * ever saying what buying one involved.
             */}
            <dl className="mt-10 grid gap-x-8 gap-y-5 sm:grid-cols-3">
              <Point term="Everything is a day or less">
                Out of the city and back the same day. Nothing here needs a
                night away.
              </Point>
              <Point term="The price is per person">
                Transport from your hotel, the guide and entry fees are in it.
                From <Price rupees={range.fromPrice} />.
              </Point>
              <Point term="Added to a trip, or on its own">
                Most people slot one into a spare morning. You do not need to be
                booked on anything else.
              </Point>
            </dl>

            <div className="mt-9 flex flex-wrap items-center gap-3">
              <LuxeButtonLink href="#browse" variant="primary">
                See all {range.count}
              </LuxeButtonLink>
              <LuxeButtonLink href="/destinations#plan" variant="ghost">
                Plan the trip around them
              </LuxeButtonLink>
            </div>
          </div>

          {/*
           * One activity, whole, beside the headline. A card the reader can
           * actually price and picture does more to explain this page than
           * another paragraph would.
           */}
          {mosaic.length === 4 ? (
            <Rise delay={0.1}>
              <ul className="grid grid-cols-2 gap-3 sm:gap-4">
                {mosaic.map((activity, index) => (
                  <li key={activity.slug}>
                    <Link
                      href={`/activities/${activity.slug}`}
                      className="group relative block overflow-hidden rounded-[var(--radius-card)]"
                    >
                      <Media
                        src={activity.image ?? activityShots[activity.slug]}
                        alt={activity.heroAlt}
                        seed={`/activities/${activity.slug}`}
                        region="assam"
                        aspect="1/1"
                        priority={index < 2}
                        sizes="(max-width: 1024px) 50vw, 24vw"
                        imageClassName="transition-transform duration-[var(--dur-image)] ease-brand motion-safe:group-hover:scale-[1.04]"
                      />
                      <span className="u-glass u-label absolute bottom-2.5 left-2.5 max-w-[calc(100%-1.25rem)] truncate rounded-full px-3 py-1.5 text-ink max-sm:hidden">
                        {activity.name}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Rise>
          ) : null}
        </div>
      </SectionShell>

      <SectionShell
        id="browse"
        tint="paper"
        width="wide"
        spacing="flush"
        className="scroll-mt-[calc(var(--header-h)+2rem)] pb-20 lg:pb-28"
      >
        <ActivityBrowser activities={all} />
      </SectionShell>

      {/* --- All eleven, on one screen -------------------------------- */}
      <SectionShell
        id="all"
        tint="sand"
        width="wide"
        className="scroll-mt-[calc(var(--header-h)+4rem)]"
      >
        <Eyebrow rule>Side by side</Eyebrow>
        <h2 className="mt-6 max-w-2xl text-36 lg:text-48">
          All {range.count}, on <Accent>one</Accent> screen
        </h2>
        <p className="mt-4 max-w-xl text-16 text-ink-soft">
          {range.inCity} of them never leave the city. The furthest is{" "}
          {range.furthestKm} km out.
        </p>

        {/*
         * A table on a desktop and a list of rows on a phone — the same
         * markup, because a table that scrolls sideways on a phone is a table
         * nobody reads. The header row is hidden below `md` and each cell
         * carries its own label there instead.
         */}
        <div className="mt-10 overflow-hidden rounded-[var(--radius-panel)] border border-[var(--ink-hairline)] bg-paper">
          <div className="u-label hidden grid-cols-[2.2fr_1fr_1fr_1fr_0.8fr] gap-4 border-b border-[var(--ink-hairline)] px-6 py-4 text-ink-faint md:grid">
            <span>What</span>
            <span>How long</span>
            <span>How far</span>
            <span>When</span>
            <span className="text-right">From</span>
          </div>

          <ul>
            {[...all]
              .sort(
                (a, b) =>
                  a.durationHours - b.durationHours ||
                  a.fromPrice - b.fromPrice,
              )
              .map((activity) => {
                const category = ACTIVITY_CATEGORIES.find(
                  (c) => c.id === activity.category,
                );
                return (
                  <li
                    key={activity.slug}
                    className="border-b border-[var(--ink-hairline)] last:border-b-0"
                  >
                    <Link
                      href={`/activities/${activity.slug}`}
                      className="group grid gap-2 px-6 py-5 transition-colors duration-[var(--dur-micro)] ease-brand hover:bg-shell md:grid-cols-[2.2fr_1fr_1fr_1fr_0.8fr] md:items-baseline md:gap-4"
                    >
                      <span>
                        <span className="block text-18 group-hover:underline">
                          {activity.name}
                        </span>
                        <span className="u-label mt-1.5 block text-ink-faint">
                          {category?.label}
                        </span>
                      </span>
                      <Cell label="How long">{activity.durationLabel}</Cell>
                      <Cell label="How far">
                        {distanceLabel(activity.distanceKm)}
                      </Cell>
                      <Cell label="When">{activity.bestTime}</Cell>
                      <span className="u-num text-16 md:text-right">
                        <Price rupees={activity.fromPrice} />
                      </span>
                    </Link>
                  </li>
                );
              })}
          </ul>
        </div>

        <p className="mt-5 text-14 text-ink-faint">
          Prices are per person and include transport from your hotel, the guide
          and entry fees. Park and permit fees where they apply are listed on
          each page.
        </p>
      </SectionShell>

      <SectionShell tint="night" spacing="tight" width="wide">
        <div className="flex flex-wrap items-end justify-between gap-8">
          <p className="max-w-2xl text-22 text-night-text lg:text-28">
            Any of these can be <Accent>built into</Accent> a trip — plan the
            days and tell us which mornings are free.
          </p>
          <LuxeButtonLink href="/destinations#plan" variant="onDark">
            Plan a trip
          </LuxeButtonLink>
        </div>
      </SectionShell>
    </>
  );
}

/** "In the city" beats "0 km", and "50 km out" beats "50". */
function distanceLabel(km: number): string {
  return km === 0 ? "In the city" : `${km} km out`;
}

function Point({
  term,
  children,
}: {
  term: string;
  children: React.ReactNode;
}) {
  return (
    <div className="border-t border-[var(--ink-hairline)] pt-4">
      <dt className="u-label text-ink">{term}</dt>
      <dd className="mt-2 text-14 text-ink-soft">{children}</dd>
    </div>
  );
}

/** Carries its own label below `md`, where the table header is not shown. */
function Cell({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <span className="text-14 text-ink-soft md:text-16">
      <span className="u-label mr-2 text-ink-faint md:hidden">{label}</span>
      {children}
    </span>
  );
}
