import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SectionShell } from "@/components/layout/SectionShell";
import { SectionHeader } from "@/components/layout/SectionHeader";
import { Reveal } from "@/components/layout/Reveal";
import { Media } from "@/components/primitives/Media";
import { StayBookingWidget } from "@/components/booking/StayBookingWidget";
import { isBookable } from "@/lib/homestay";
import { StayEnquiryPanel } from "@/components/booking/StayEnquiryPanel";
import { Amenities } from "@/components/homestays/Amenities";
import { HouseFacts } from "@/components/homestays/HouseFacts";
import { HouseHighlights } from "@/components/homestays/HouseHighlights";
import { HouseGallery } from "@/components/homestays/HouseGallery";
import { HouseLocator } from "@/components/homestays/LocatorMap";
import { StayCard } from "@/components/cards/ResultCard";
import { Eyebrow } from "@/components/primitives/Eyebrow";
import { Chip } from "@/components/primitives/Chip";
import { Price } from "@/components/currency/Price";
import { toISO } from "@/lib/date";
import {
  getHomestayBySlug,
  getHomestays,
  getHomestaysByState,
} from "@/lib/content-db";
import { getDestinationName } from "@/content/destinations";
import type { MealPlan } from "@/content/types";
import { JsonLd, breadcrumbSchema } from "@/components/seo/JsonLd";

export async function generateStaticParams() {
  return (await getHomestays()).map((stay) => ({ slug: stay.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const stay = await getHomestayBySlug(slug);
  if (!stay) return {};
  return {
    alternates: { canonical: `/homestays/${slug}` },
    title: stay.name,
    description: stay.intro.slice(0, 155),
  };
}

/**
 * What each meal plan actually means on the night, in a sentence.
 *
 * The index shows these as two-word labels because it is comparing twelve
 * houses; here there is room to say what you will be eating and with whom,
 * which on a homestay is most of the decision.
 */
const MEALS_NOTE: Record<MealPlan, string> = {
  "full-board":
    "All three meals are cooked in the house and eaten with the family. Tell us about anything you cannot eat and the kitchen will work around it.",
  "half-board":
    "Breakfast and dinner are cooked in the house. Lunch is your own, and your hosts will tell you where to find it.",
  breakfast:
    "Breakfast is included. The family will point you at the places they eat the rest of the time.",
  none: "No meals are included. There is somewhere to eat within walking distance and your hosts will say which.",
};

export default async function HomestayPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const stay = await getHomestayBySlug(slug);
  if (!stay) notFound();

  // Computed on the server so the default check-in date is identical in the
  // HTML and on hydration.
  const today = toISO(new Date());

  const nearby = (await getHomestaysByState(stay.state)).filter(
    (s) => s.slug !== slug,
  );
  const stateName = getDestinationName(stay.state);
  /* Hero first, then the rest of the set. `filter` because `image` is
     optional on the type and a hole in the middle of a strip is worse than
     a shorter strip. */
  const gallery = [stay.image, ...(stay.gallery ?? [])].filter(
    (src): src is string => Boolean(src),
  );

  return (
    <>
      <JsonLd
        data={breadcrumbSchema([
          { name: "Homestays", path: "/homestays" },
          { name: stay.name, path: `/homestays/${slug}` },
        ])}
      />
      <article className="pt-[var(--header-h)]">
        <div className="u-container-wide pt-10 lg:pt-14">
          {/*
           * Title above the photograph, which is the one structural thing
           * that makes a listing read as a listing rather than as an article
           * about a house. Everything else on this page follows from it: you
           * know what you are looking at before you look at it, and the
           * rating and the place are the next two things you want.
           *
           * Deliberately not wrapped in `Reveal` — this is the LCP element
           * and a scroll reveal starts at opacity 0.
           */}
          {/* The way back to the list you came from. A detail page reached
              by a click needs a way out that is not the browser's back
              button — there was none, which on a phone meant the only route
              back to the other three houses was the main navigation. */}
          <Link
            href="/homestays"
            className="u-label inline-flex min-h-9 items-center gap-2 text-ink-faint transition-colors hover:text-ink"
          >
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              className="size-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M14 6 8 12l6 6" />
            </svg>
            All homestays
          </Link>

          <h1 className="lg:text-56 mt-4 max-w-3xl text-36">{stay.name}</h1>

          {/*
           * Separators between the items, not after them.
           *
           * This was `<span>·</span>` siblings in a wrapping flex row, which
           * on a 390px phone wrapped after "94 reviews" and left the middot
           * stranded at the end of the line with nothing following it. The
           * separator now belongs to the item it precedes, so it wraps with
           * it and can never end a line.
           */}
          <p className="mt-4 flex flex-wrap items-center text-16 text-ink-soft">
            {/* Shown only where real reviews exist. These four houses have
                none yet, and a fabricated score beside a real business name
                is the single most dangerous field on this page. */}
            {stay.rating !== undefined ? (
              <span className="u-num">
                <span aria-hidden="true" className="text-clay-ink">
                  ★
                </span>{" "}
                {stay.rating.toFixed(1)}
              </span>
            ) : null}
            {stay.reviewCount !== undefined ? (
              <span className="u-num">
                <span aria-hidden="true" className="px-3">
                  ·
                </span>
                {stay.reviewCount} reviews
              </span>
            ) : null}
            {/*
              The locality takes its own line on a phone, with no separator.
              Attaching the separator to the item it precedes stopped it
              being stranded at the end of a line and promptly stranded it at
              the *start* of the next one instead — a dangling middot either
              way. Below `sm` there is no separator to dangle, because there
              is nothing beside it to separate.
            */}
            <span
              className={stay.rating !== undefined ? "w-full sm:w-auto" : ""}
            >
              {stay.rating !== undefined ? (
                <span aria-hidden="true" className="hidden px-3 sm:inline">
                  ·
                </span>
              ) : null}
              {stay.locality}, {stateName}
            </span>
          </p>

          {/*
            What kind of place this is. Every hotel listing carries the
            property type near the name, and on these four houses it is also
            the only categorical fact above the fold that survives — the
            occupancy and room counts `HouseFacts` used to print have not
            been supplied.

            The neighbourhood is deliberately *not* repeated here. It is on
            the line directly above, and "Kharghuli" twice within eight
            pixels reads as a templating mistake rather than as emphasis.
          */}
          <p className="mt-5">
            <Chip tone="sage">Homestay</Chip>
          </p>

          {/* The specs, above the fold rather than buried in the first
              paragraph block a thousand pixels down. See `HouseFacts`. */}
          <HouseFacts stay={stay} className="mt-6" />

          {/*
           * The photographs.
           *
           * Where a house has a set, this is a capped frame with a strip of
           * squares under it — see `HouseGallery` for why the big one is
           * shorter than it was and why the thumbnails are square.
           *
           * Where it has only the one, `Media` still renders it, because
           * `Media` is also the tier that holds the aspect ratio when there
           * is no image at all. A single-photograph house gets a single
           * photograph rather than a strip padded out with stock that
           * belongs to no particular building.
           */}
          {gallery.length > 1 ? (
            <HouseGallery
              images={gallery}
              alt={stay.heroAlt}
              className="mt-8"
            />
          ) : (
            <div className="mt-8 overflow-hidden rounded-[var(--radius-media)]">
              <Media
                alt={stay.heroAlt}
                src={stay.image}
                seed={stay.slug}
                region={stay.region}
                aspect="16/9"
                priority
                sizes="(max-width: 1024px) 100vw, 1200px"
                className="h-[clamp(14rem,46vh,30rem)]"
              />
            </div>
          )}
        </div>

        <div className="u-container pt-14 pb-24 lg:pt-20 lg:pb-36">
          <div className="grid gap-x-20 gap-y-12 lg:grid-cols-[1fr_380px]">
            <div className="min-w-0 divide-y divide-[var(--ink-hairline)]">
              {/* --- Who keeps it, and what you get ------------------- */}
              <Block first>
                {/*
                  The heading works without a host.
                  It read "{A room|A house} kept by {hostName}" and rendered
                  as the words "A house kept by" followed by nothing the
                  moment the Guwahati houses arrived without a family name —
                  a dangling preposition at 28px, at the top of the page.
                  The host gets named here only when we have been told the
                  name, and `Meet your hosts` below carries the rest.
                */}
                <h2 className="text-22 lg:text-28">
                  {stay.hostName
                    ? `${stay.bedrooms === 1 ? "A room" : "A house"} kept by ${stay.hostName}`
                    : `Homestay in ${stay.locality.split(",")[0]}`}
                </h2>
                {/* The specs line that used to sit here now sits under the
                    title as `HouseFacts`, where somebody can read it before
                    scrolling. Repeating it here would be the same four facts
                    twice on one screen. */}
                {/* The decisive facts, before the prose that buries them. */}
                <HouseHighlights stay={stay} className="mt-7 max-w-prose" />

                <p className="mt-7 max-w-prose text-18 text-ink-soft">
                  {stay.intro}
                </p>

                {/* The body continues the intro — same block, because a
                    hairline between them reads as a section break in the
                    middle of one description. */}
                {stay.body.map((paragraph) => (
                  <p
                    key={paragraph}
                    className="mt-5 max-w-prose text-16 text-ink-soft"
                  >
                    {paragraph}
                  </p>
                ))}
              </Block>

              {/* --- Rooms ------------------------------------------- */}
              {/*
                Omitted entirely where the house has not told us its rooms.
                The intro sentence was "{bedrooms} rooms, sleeping
                {maxGuests} between them", which with both unset printed
                "undefined rooms, sleeping undefined" under a heading
                promising to describe them.
              */}
              {stay.rooms.length > 0 ? (
                <Block>
                  <h2 className="text-22 lg:text-28">Where you sleep</h2>
                  {stay.bedrooms && stay.maxGuests ? (
                    <p className="mt-4 max-w-prose text-16 text-ink-soft">
                      {stay.bedrooms} rooms, sleeping {stay.maxGuests} between
                      them. Rates are per room per night, set by the house, and
                      you can take one room or all of them.
                    </p>
                  ) : null}
                  <ul className="mt-8 grid gap-6 sm:grid-cols-2">
                    {stay.rooms.map((room) => (
                      <li
                        key={room.name}
                        className="flex flex-col rounded-[var(--radius-card)] border border-[var(--ink-hairline)] p-6"
                      >
                        <div className="flex items-baseline justify-between gap-3">
                          <h3 className="text-18">{room.name}</h3>
                          <p className="u-num shrink-0 text-16">
                            <Price rupees={room.perNight} />
                          </p>
                        </div>
                        <p className="u-label mt-2 text-ink-faint">
                          Sleeps {room.sleeps} · per night
                        </p>
                        <p className="mt-4 flex-1 text-16 text-ink-soft">
                          {room.description}
                        </p>
                        <ul className="mt-5 flex flex-wrap gap-1.5">
                          {room.amenities.map((amenity) => (
                            <li key={amenity}>
                              <Chip>{amenity}</Chip>
                            </li>
                          ))}
                        </ul>
                      </li>
                    ))}
                  </ul>
                </Block>
              ) : null}

              {/* --- Amenities --------------------------------------- */}
              <Block>
                <h2 className="text-22 lg:text-28">What this place offers</h2>
                <Amenities amenities={stay.amenities} className="mt-8" />
              </Block>

              {/* --- The map ----------------------------------------- */}
              <Block>
                <h2 className="text-22 lg:text-28">Where you will be</h2>
                <HouseLocator stay={stay} tall className="mt-8" />
                <p className="mt-6 max-w-prose text-16 text-ink-soft">
                  {stateName}. The pin is the neighbourhood, not the doorstep —
                  exact directions come with your booking confirmation, which is
                  how the family would rather have it.
                </p>
              </Block>

              {/* --- The host ---------------------------------------- */}
              {stay.hostName && stay.hostStory ? (
                <Block>
                  <h2 className="text-22 lg:text-28">Meet your hosts</h2>
                  <div className="mt-8 max-w-prose rounded-[var(--radius-card)] bg-shell p-6 lg:p-8">
                    <Eyebrow tone="sage">Hosted by</Eyebrow>
                    <p className="mt-4 text-22">{stay.hostName}</p>
                    <p className="mt-4 text-16 text-ink-soft">
                      {stay.hostStory}
                    </p>
                  </div>
                </Block>
              ) : null}

              {/* --- Things to know ---------------------------------- */}
              <Block>
                <h2 className="text-22 lg:text-28">Things to know</h2>
                <div className="mt-8 grid gap-10 sm:grid-cols-3">
                  {stay.houseRules.length > 0 ? (
                    <div>
                      <Eyebrow className="mb-4">House rules</Eyebrow>
                      <ul className="flex flex-col gap-3">
                        {stay.houseRules.map((item) => (
                          <li key={item} className="text-16 text-ink-soft">
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                  {stay.mealsIncluded ? (
                    <div>
                      <Eyebrow className="mb-4">Meals</Eyebrow>
                      <p className="text-16 text-ink-soft">
                        {MEALS_NOTE[stay.mealsIncluded]}
                      </p>
                    </div>
                  ) : null}
                  <div>
                    <Eyebrow className="mb-4">Booking</Eyebrow>
                    <p className="text-16 text-ink-soft">
                      Nothing is payable here. We check the dates with the
                      family and confirm the rate in writing, usually the same
                      day.
                    </p>
                  </div>
                </div>
              </Block>
            </div>

            {/* Sticky panel. Ordered first on mobile so the rate is above
                the fold, as it is on the reference. */}
            <div className="order-first lg:order-none">
              <div className="lg:sticky lg:top-[calc(var(--header-h)+2.5rem)]">
                {/*
                  A rate and rooms, or an enquiry. `StayBookingWidget` is
                  arithmetic over a nightly rate; with neither it would be a
                  form of blanks that reads as broken. See
                  `StayEnquiryPanel` — the slot keeps its shape and changes
                  what it offers.
                */}
                {isBookable(stay) ? (
                  <StayBookingWidget stay={stay} today={today} />
                ) : (
                  <StayEnquiryPanel stay={stay} />
                )}
              </div>
            </div>
          </div>
        </div>
      </article>

      {nearby.length > 0 ? (
        <>
          <SectionShell tint="shell">
            <SectionHeader
              eyebrow="Also in this state"
              title="Other houses nearby"
              link={{ href: "/homestays", label: "All homestays" }}
              align="split"
            />
            <ul className="grid gap-12 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
              {nearby.map((other, index) => (
                <li key={other.slug}>
                  <Reveal delay={index * 0.06}>
                    <StayCard
                      stay={other}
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

/**
 * One section of the listing body.
 *
 * Airbnb separates these with a hairline and nothing else — no tabs, no
 * sticky rail, no eyebrow. The page is read top to bottom once, and a
 * navigation aid for seven short sections is furniture. The divider comes
 * from `divide-y` on the parent, so this only owns its own spacing.
 */
function Block({
  first = false,
  children,
}: {
  first?: boolean;
  children: React.ReactNode;
}) {
  return <section className={first ? "pb-12" : "py-12"}>{children}</section>;
}
