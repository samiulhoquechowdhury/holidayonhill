import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getBike, getStatus, categoryLabel, rupees } from "@/lib/fleet";
import { describeStatus } from "@/lib/availability";
import { AvailabilityBadge } from "@/components/AvailabilityBadge";
import { BikeDock } from "@/components/book/BikeDock";
import { parseRange } from "@/lib/dates";
import { site } from "@/config/site";
import { bikePhoto } from "@/lib/photo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const result = await getBike(slug);
  if (!result.ok) return { title: "Bike" };

  const bike = result.data;
  return {
    title: `${bike.name} on hire in ${site.city}`,
    description: `${bike.strapline} ${rupees(bike.pricePerDay)} a day from ${site.name}, delivered anywhere in ${site.city}.`,
    alternates: { canonical: `/fleet/${bike.slug}` },
    openGraph: {
      title: `${bike.name} — ${rupees(bike.pricePerDay)} a day`,
      description: bike.strapline,
    },
  };
}

/**
 * One bike: what it is, what it costs, and whether it is free.
 *
 * ## Why booking is its own flow and not a form at the foot of this page
 *
 * It was the form, and on a phone that meant eleven fields below a page of
 * specification, with the price scrolled out of sight while filling them in.
 * Booking now has its own focused flow (`/book/[slug]`) that checks the dates
 * first, with the total always in the dock. This page decides; that one
 * books. The dock here is the bridge, always one tap away.
 */
export default async function BikePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  /* Dates carried from the fleet search, so they are not asked twice. */
  const range = parseRange(sp.from, sp.to);
  const [result, statuses] = await Promise.all([getBike(slug), getStatus()]);

  /*
   * A draft bike 404s rather than 403s. The API already refuses to hire one
   * out; this keeps an unpublished model from being confirmed to exist by
   * somebody guessing a URL.
   */
  if (!result.ok) notFound();

  const bike = result.data;
  if (bike.status !== "published") notFound();

  const unlimited = bike.kmPerDayIncluded === null;
  const photo = bikePhoto(bike);
  const status = statuses.get(bike.slug);
  const live = describeStatus(status);
  const away = status !== undefined && status.unitsFree === 0;
  const bookHref = `/book/${bike.slug}${range ? `?from=${range.from}&to=${range.to}` : ""}`;

  const specs: { label: string; value: string }[] = [
    { label: "Kind", value: categoryLabel(bike.category) },
    {
      label: "Engine",
      value: bike.engineCc === null ? "Electric motor" : `${bike.engineCc}cc`,
    },
    {
      label: "Transmission",
      value:
        bike.transmission === "automatic" ? "Automatic — no gears" : "Geared",
    },
    {
      label: "Mileage",
      value:
        bike.mileageKmpl === null
          ? "Charges from a wall socket"
          : `About ${bike.mileageKmpl} km per litre`,
    },
    {
      label: "Seats",
      value: bike.seats === 1 ? "Rider only" : "Rider and pillion",
    },
    {
      label: "Helmets",
      value:
        bike.helmetsIncluded === 0
          ? "Bring your own"
          : `${bike.helmetsIncluded} included`,
    },
    { label: "Minimum age", value: `${bike.minimumAge}` },
    {
      label: "Kilometres",
      value: unlimited
        ? "Unlimited"
        : `${bike.kmPerDayIncluded} a day, then ${rupees(bike.excessKmCharge ?? 0)} a km`,
    },
  ];

  const rates: { label: string; value: string }[] = [
    { label: "Per day", value: rupees(bike.pricePerDay) },
    ...(bike.pricePerHour !== null
      ? [{ label: "Per hour", value: rupees(bike.pricePerHour) }]
      : []),
    ...(bike.pricePerWeek !== null
      ? [
          {
            label: "Per week",
            value: `${rupees(bike.pricePerWeek)} — works out at ${rupees(
              Math.round(bike.pricePerWeek / 7),
            )} a day`,
          },
        ]
      : []),
    ...(bike.pricePerMonth !== null
      ? [
          {
            label: "Per month",
            value: `${rupees(bike.pricePerMonth)} — works out at ${rupees(
              Math.round(bike.pricePerMonth / 30),
            )} a day`,
          },
        ]
      : []),
    { label: "Deposit", value: `${rupees(bike.deposit)}, refundable` },
  ];

  return (
    <>
      <div className="mx-auto max-w-6xl px-5 pt-8">
        <Link
          href="/fleet"
          className="text-14 text-ink-soft underline-offset-4 hover:text-ink hover:underline"
        >
          ← The whole fleet
        </Link>
      </div>

      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-8 lg:grid-cols-[1.1fr_1fr] [&>*]:min-w-0">
        <div>
          <figure>
            <div className="border-line bg-sunken relative overflow-hidden rounded-[1.75rem] border">
              {photo ? (
                /* eslint-disable-next-line @next/next/no-img-element -- local WebP or API path */
                <img
                  src={photo.src}
                  alt={photo.alt}
                  className="aspect-[4/3] w-full object-cover"
                  style={{ objectPosition: photo.focus }}
                />
              ) : (
                <div className="flex aspect-[4/3] items-center justify-center px-8 text-center text-14 text-ink-faint">
                  We have not photographed this one yet. Ask us and we will send
                  you a picture of the actual bike.
                </div>
              )}
              <span className="glass text-bone absolute top-4 left-4 rounded-full px-3 py-1.5 text-12 font-medium">
                {categoryLabel(bike.category)}
              </span>
            </div>
            {photo && !bike.image ? (
              <figcaption className="mt-2 text-12 text-ink-faint">
                Representative photo of this model
                {photo.credit ? ` · ${photo.credit}` : ""}. Ask us for a picture
                of the actual bike.
              </figcaption>
            ) : null}
          </figure>

          {bike.gallery.length > 0 ? (
            <div className="mt-3 grid grid-cols-4 gap-3">
              {bike.gallery.slice(0, 8).map((path) => (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  key={path}
                  src={path}
                  alt=""
                  loading="lazy"
                  className="border-line aspect-square w-full rounded-lg border object-cover"
                />
              ))}
            </div>
          ) : null}

          <h1 className="display mt-9 text-[clamp(2.75rem,6vw,4.75rem)]">
            {bike.name}
          </h1>
          <p className="mt-2 text-16 text-ink-soft sm:text-18">
            {bike.strapline}
          </p>

          {bike.experienceNote ? (
            <p className="mt-5 rounded-[var(--radius-input)] border border-[var(--color-flag)] bg-[var(--color-flag-wash)] px-4 py-3 text-14">
              <strong className="font-semibold">
                Before you book this one.
              </strong>{" "}
              {bike.experienceNote}
            </p>
          ) : null}

          <h2 className="display mt-12 text-[1.9rem]">The machine</h2>
          <dl className="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {specs.map((spec) => (
              <div key={spec.label} className="border-line border-b pb-2">
                <dt className="text-12 tracking-[0.06em] text-ink-faint uppercase">
                  {spec.label}
                </dt>
                <dd className="text-15 tnum mt-0.5">{spec.value}</dd>
              </div>
            ))}
          </dl>

          {bike.features.length > 0 ? (
            <>
              <h2 className="display mt-12 text-[1.9rem]">What it has</h2>
              <ul className="text-15 mt-3 grid gap-1.5 sm:grid-cols-2">
                {bike.features.map((feature) => (
                  <li key={feature} className="text-ink-soft">
                    — {feature}
                  </li>
                ))}
              </ul>
            </>
          ) : null}

          <h2 className="display mt-12 text-[1.9rem]">What it costs</h2>
          <dl className="mt-4 grid gap-2">
            {rates.map((rate) => (
              <div
                key={rate.label}
                className="border-line flex flex-wrap items-baseline justify-between gap-2 border-b pb-2"
              >
                <dt className="text-14 text-ink-soft">{rate.label}</dt>
                <dd className="text-15 tnum font-medium">{rate.value}</dd>
              </div>
            ))}
          </dl>
          <p className="text-13 mt-3 text-ink-soft">
            Fuel is not included — bring it back with as much as it went out
            with. A longer hire is never priced above a shorter one, so if a
            week is cheaper than your six days, you pay for the week.
          </p>
        </div>

        {/*
          The booking card sticks beside the specification on a wide screen,
          because the specification is what somebody is weighing up. On a
          phone the dock does its job, so the card simply follows.
        */}
        <div className="lg:sticky lg:top-28 lg:self-start">
          <div
            id="book-card"
            className="border-line rounded-[1.75rem] border bg-shell p-6 shadow-[0_30px_80px_-44px_rgb(16_24_20/0.3)] sm:p-7"
          >
            <AvailabilityBadge text={live} />
            <p className="mt-5 text-14 text-ink-soft">
              <span className="tnum display text-[2.6rem] text-[var(--color-beep-ink)]">
                {rupees(bike.pricePerDay)}
              </span>{" "}
              a day
            </p>
            <p className="text-13 mt-1 text-ink-soft">
              + {rupees(bike.deposit)} deposit, refundable ·{" "}
              {bike.unitsTotal === 1
                ? "we have one of these"
                : `we have ${bike.unitsTotal} of these`}
            </p>

            <Link
              href={bookHref}
              className="press mt-6 flex h-14 w-full items-center justify-center gap-2 rounded-full bg-[var(--color-beep)] text-16 font-semibold text-night shadow-[0_0_34px_-8px_var(--color-beep)] hover:bg-ink hover:text-paper"
            >
              {away ? "Pick your dates" : "Book this bike"}
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="size-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </Link>
            <a
              href={`https://wa.me/${site.contact.whatsapp}?text=${encodeURIComponent(`Hi BeepDrive, is the ${bike.name} free for my dates?`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="press border-line hover:border-line-strong mt-3 flex h-12 w-full items-center justify-center rounded-full border text-14 text-ink"
            >
              Ask on WhatsApp
            </a>

            <ul className="text-13 mt-6 grid gap-2.5 text-ink-soft">
              {[
                "Four steps, about a minute",
                "Checked against the fleet as you pick dates",
                "Nothing charged online — pay on collection",
                `Delivered anywhere in ${site.city}`,
              ].map((line) => (
                <li key={line} className="flex items-start gap-2.5">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    className="mt-0.5 size-4 shrink-0 text-[var(--color-beep-ink)]"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M5 12l5 5L20 7" />
                  </svg>
                  {line}
                </li>
              ))}
            </ul>

            <hr className="border-line my-5" />

            <h2 className="text-14 font-semibold">Bring with you</h2>
            <ul className="text-13 mt-2 grid gap-1 text-ink-soft">
              {site.documents.map((doc) => (
                <li key={doc}>— {doc}</li>
              ))}
              <li>— The deposit, {rupees(bike.deposit)}</li>
            </ul>
            <p className="mt-3 text-12 text-ink-soft">
              Read the{" "}
              <Link href="/terms" className="underline underline-offset-4">
                hire terms
              </Link>{" "}
              before you collect.
            </p>
          </div>
        </div>
      </div>

      <BikeDock
        href={bookHref}
        name={bike.name}
        price={rupees(bike.pricePerDay)}
        thumb={photo?.small ?? null}
        live={live}
        away={away}
        watch="book-card"
      />
    </>
  );
}
