import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Reveal } from "@/components/layout/Reveal";
import { Media } from "@/components/primitives/Media";
import { LuxeButtonLink } from "@/components/primitives/LuxeButton";
import { Price } from "@/components/currency/Price";
import {
  ActivityTile,
  distanceLabel,
} from "@/components/activities/ActivityTile";
import {
  getActivities,
  getActivityBySlug,
  getRelatedActivities,
  getSiteCopy,
} from "@/lib/content-db";
import { ACTIVITY_CATEGORIES } from "@/content/activities";
import { activityShots } from "@/config/showcase";
import { whatsappHref } from "@/config/site";
import type { Activity } from "@/content/types";
import { JsonLd, breadcrumbSchema } from "@/components/seo/JsonLd";

export async function generateStaticParams() {
  return (await getActivities()).map((activity) => ({ slug: activity.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const activity = await getActivityBySlug(slug);
  if (!activity) return {};
  return {
    alternates: { canonical: `/activities/${slug}` },
    title: activity.name,
    description: activity.intro.slice(0, 155),
  };
}

/**
 * One activity.
 *
 * Renders through the same `DetailLayout` as trips, homestays and events, so
 * a half-day on the river reads as the same kind of object as a nine-day
 * expedition — gallery, title block, sticky panel, tabbed body.
 *
 * The panel is not a booking widget. These are not sold on their own: they go
 * into a trip, and the honest thing for the panel to do is state the price,
 * say when it runs and hand you to the planner rather than take a card for a
 * two-hour boat ride.
 */
/**
 * One activity.
 *
 * Laid out like a homestay's page, so the site reads as one product: the
 * way back, the name, the facts that decide it in one row, one large
 * photograph, then the detail on the left and a price panel that stays in
 * view on the right. Below, four more things to do, in the same square
 * cards as every other listing.
 *
 * One photograph, not a gallery: each activity has one real picture, and a
 * gallery padded with stand-ins shows the same image twice.
 */
export default async function ActivityDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const activity = await getActivityBySlug(slug);
  if (!activity) notFound();

  const [related, copy] = await Promise.all([
    getRelatedActivities(slug, 4),
    getSiteCopy(),
  ]);
  const categoryLabel =
    ACTIVITY_CATEGORIES.find((c) => c.id === activity.category)?.label ??
    activity.category;

  const facts = [
    { label: "How long", value: activity.durationLabel, icon: ICONS.clock },
    {
      label: "How far",
      value: distanceLabel(activity.distanceKm),
      icon: ICONS.pin,
    },
    {
      label: "Group",
      value: `Up to ${activity.groupSizeMax}`,
      icon: ICONS.people,
    },
    { label: "Best time", value: activity.bestTime, icon: ICONS.sun },
  ];

  return (
    <>
      <JsonLd
        data={breadcrumbSchema([
          { name: "Activities", path: "/activities" },
          { name: activity.name, path: `/activities/${slug}` },
        ])}
      />
      <article className="pt-[var(--header-h)]">
        <div className="u-container-wide pt-10 lg:pt-14">
          <Link
            href="/activities"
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
            All activities
          </Link>

          <p className="u-label mt-6 text-ink-faint">
            {categoryLabel} · {activity.locality}
          </p>
          <h1 className="mt-3 max-w-4xl font-display text-36 leading-[1.05] sm:text-48 lg:text-64">
            {activity.name}
          </h1>
          <p className="mt-4 max-w-2xl text-18 text-ink-soft">
            {activity.strapline}
          </p>

          <dl className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {facts.map((fact) => (
              <div
                key={fact.label}
                className="flex items-center gap-3 rounded-[var(--radius-card)] border border-[var(--ink-hairline)] bg-paper p-4"
              >
                <span
                  aria-hidden="true"
                  className="grid size-10 shrink-0 place-items-center rounded-full bg-shell text-ink"
                >
                  {fact.icon}
                </span>
                <span className="min-w-0">
                  <dt className="u-label text-ink-faint">{fact.label}</dt>
                  <dd className="mt-0.5 truncate text-14 sm:text-16">
                    {fact.value}
                  </dd>
                </span>
              </div>
            ))}
          </dl>

          <div className="mt-8 overflow-hidden rounded-[var(--radius-frame)]">
            <Media
              alt={activity.heroAlt}
              src={activity.image ?? activityShots[slug]}
              seed={`/activities/${slug}`}
              region="assam"
              aspect="21/9"
              priority
              sizes="(max-width: 1024px) 100vw, 1400px"
              className="max-sm:aspect-[4/3]"
            />
          </div>
        </div>

        <div className="u-container-wide pt-14 pb-24 lg:pt-20 lg:pb-32">
          <div className="grid gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,1fr)_380px]">
            <div className="min-w-0 divide-y divide-[var(--ink-hairline)]">
              <section className="pb-12">
                <h2 className="text-28">What it is</h2>
                <p className="mt-5 max-w-prose text-18 text-ink">
                  {activity.intro}
                </p>
                {activity.body.map((paragraph) => (
                  <p
                    key={paragraph}
                    className="mt-5 max-w-prose text-16 text-ink-soft"
                  >
                    {paragraph}
                  </p>
                ))}
              </section>

              {activity.highlights.length > 0 ? (
                <section className="py-12">
                  <h2 className="text-28">What you will see</h2>
                  <ol className="mt-6 grid gap-3 sm:grid-cols-2">
                    {activity.highlights.map((highlight, index) => (
                      <li
                        key={highlight}
                        className="flex gap-4 rounded-[var(--radius-card)] bg-shell p-5"
                      >
                        <span className="u-num grid size-8 shrink-0 place-items-center rounded-full bg-ink text-12 text-paper">
                          {index + 1}
                        </span>
                        <span className="text-16">{highlight}</span>
                      </li>
                    ))}
                  </ol>
                </section>
              ) : null}

              <section className="py-12">
                <h2 className="text-28">What the price covers</h2>
                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  <List title="Included" items={activity.includes} tone="yes" />
                  <List
                    title="Not included"
                    items={activity.excludes}
                    tone="no"
                  />
                </div>
              </section>

              <section className="pt-12">
                <h2 className="text-28">Where we meet</h2>
                <p className="mt-5 max-w-prose text-16 text-ink-soft">
                  {activity.meetingPoint}
                </p>
                <p className="mt-3 max-w-prose text-14 text-ink-faint">
                  Transport from your hotel in Guwahati is included; the driver
                  will call the evening before with a pickup time.
                </p>
              </section>
            </div>

            <aside className="u-sticky-panel lg:self-start">
              <ActivityPanel
                activity={activity}
                whatsapp={copy.contact.whatsapp}
              />
            </aside>
          </div>
        </div>
      </article>

      {related.length > 0 ? (
        <section className="bg-shell py-20 lg:py-28">
          <div className="u-container-wide">
            <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="u-label text-ink-faint">
                  Also within a day of the city
                </p>
                <h2 className="mt-3 font-display text-36 lg:text-48">
                  Other things to do
                </h2>
              </div>
              <Link
                href="/activities"
                className="u-label text-ink underline underline-offset-4"
              >
                All activities
              </Link>
            </div>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
              {related.map((other, index) => (
                <li key={other.slug}>
                  <Reveal delay={index * 0.06}>
                    <ActivityTile activity={other} />
                  </Reveal>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}
    </>
  );
}

/** The price and the way to book, kept in view beside the page. */
function ActivityPanel({
  activity,
  whatsapp,
}: {
  activity: Activity;
  whatsapp: string;
}) {
  const ask = whatsappHref(whatsapp);
  return (
    <div className="rounded-[var(--radius-panel)] border border-[var(--ink-hairline)] bg-paper p-7 shadow-[var(--shadow-soft)]">
      <p className="u-label text-ink-faint">From</p>
      <p className="u-num mt-2 font-display text-48 leading-none">
        <Price rupees={activity.fromPrice} variant="stacked" />
      </p>
      <p className="mt-2 text-14 text-ink-soft">
        a person · transport, guide and entry included
      </p>

      <dl className="mt-7 flex flex-col gap-4 border-t border-[var(--ink-hairline)] pt-6">
        <Row label="How long" value={activity.durationLabel} />
        <Row label="When" value={activity.bestTime} />
        <Row label="Group" value={`Up to ${activity.groupSizeMax}`} />
      </dl>

      <LuxeButtonLink
        href="/destinations#plan"
        variant="clay"
        block
        className="mt-7"
      >
        Add it to a trip
      </LuxeButtonLink>
      <a
        href={`${ask}?text=${encodeURIComponent(`Hello, I would like to ask about ${activity.name}.`)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 flex min-h-12 items-center justify-center rounded-full border border-[var(--ink-hairline-strong)] text-16 text-ink transition-colors hover:border-ink"
      >
        Ask on WhatsApp
      </a>
      <p className="mt-4 text-14 text-ink-faint">
        Most people add an activity to a trip. Plan the days and tell us which
        mornings are free.
      </p>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="u-label text-ink-faint">{label}</dt>
      <dd className="text-right text-14">{value}</dd>
    </div>
  );
}

function List({
  title,
  items,
  tone,
}: {
  title: string;
  items: string[];
  tone: "yes" | "no";
}) {
  return (
    <div className="rounded-[var(--radius-card)] border border-[var(--ink-hairline)] p-6">
      <h3 className="u-label text-ink-faint">{title}</h3>
      {items.length > 0 ? (
        <ul className="mt-4 flex flex-col gap-3">
          {items.map((item) => (
            <li key={item} className="flex gap-3 text-16 text-ink-soft">
              <span
                aria-hidden="true"
                className={
                  tone === "yes" ? "mt-0.5 text-sage" : "mt-0.5 text-ink-faint"
                }
              >
                {tone === "yes" ? "✓" : "—"}
              </span>
              {item}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-16 text-ink-soft">Nothing to list.</p>
      )}
    </div>
  );
}

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

const ICONS = {
  clock: (
    <svg viewBox="0 0 24 24" className="size-5" {...stroke}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  ),
  pin: (
    <svg viewBox="0 0 24 24" className="size-5" {...stroke}>
      <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" />
      <circle cx="12" cy="10" r="2.3" />
    </svg>
  ),
  people: (
    <svg viewBox="0 0 24 24" className="size-5" {...stroke}>
      <circle cx="9" cy="8.5" r="3" />
      <path d="M3.5 19c0-3 2.5-5 5.5-5s5.5 2 5.5 5" />
      <path d="M16 6.2a3 3 0 0 1 0 5.6M17.5 14.2c1.8.6 3 2.3 3 4.8" />
    </svg>
  ),
  sun: (
    <svg viewBox="0 0 24 24" className="size-5" {...stroke}>
      <circle cx="12" cy="12" r="3.5" />
      <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" />
    </svg>
  ),
};
