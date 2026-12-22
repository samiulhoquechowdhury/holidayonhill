import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getBike, categoryLabel, rupees } from "@/lib/fleet";
import { BookingForm } from "@/components/BookingForm";
import { parseRange } from "@/lib/dates";
import { site } from "@/config/site";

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
 * One bike, and the form to hire it.
 *
 * ## Why the form is on this page and not a separate step
 *
 * A rental is one machine and one window. Sending somebody to `/book?bike=…`
 * adds a page load between deciding and booking, and the thing they want to
 * check while filling it in — the deposit, the kilometre allowance, whether
 * it is too big for them — is on this page. So the specification is beside
 * the form, and the form is the bottom of the page.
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
  const result = await getBike(slug);

  /*
   * A draft bike 404s rather than 403s. The API already refuses to hire one
   * out; this keeps an unpublished model from being confirmed to exist by
   * somebody guessing a URL.
   */
  if (!result.ok) notFound();

  const bike = result.data;
  if (bike.status !== "published") notFound();

  const unlimited = bike.kmPerDayIncluded === null;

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

      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-8 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <div className="border-line bg-sunken overflow-hidden rounded-[var(--radius-card)] border">
            {bike.image ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={bike.image}
                alt={bike.heroAlt}
                className="aspect-[4/3] w-full object-cover"
              />
            ) : (
              <div className="flex aspect-[4/3] items-center justify-center px-8 text-center text-14 text-ink-faint">
                We have not photographed this one yet. Ask us and we will send
                you a picture of the actual bike.
              </div>
            )}
          </div>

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

          <h1 className="text-40 mt-7 font-semibold">{bike.name}</h1>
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

          <h2 className="mt-9 text-22 font-semibold">The machine</h2>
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
              <h2 className="mt-9 text-22 font-semibold">What it has</h2>
              <ul className="text-15 mt-3 grid gap-1.5 sm:grid-cols-2">
                {bike.features.map((feature) => (
                  <li key={feature} className="text-ink-soft">
                    — {feature}
                  </li>
                ))}
              </ul>
            </>
          ) : null}

          <h2 className="mt-9 text-22 font-semibold">What it costs</h2>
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
          The form sticks beside the specification on a wide screen, because
          the specification is what somebody is checking while they fill it in.
          On a phone it simply follows.
        */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="border-line rounded-[var(--radius-card)] border bg-shell p-5 sm:p-6">
            <p className="text-14 text-ink-soft">
              <span className="tnum text-28 font-semibold text-ink">
                {rupees(bike.pricePerDay)}
              </span>{" "}
              a day
            </p>
            <p className="text-13 mt-1 text-ink-soft">
              {bike.unitsTotal === 1
                ? "We have one of these."
                : `We have ${bike.unitsTotal} of these.`}{" "}
              Booking holds it for your dates.
            </p>

            <hr className="border-line my-5" />

            <BookingForm bike={bike} initial={range} />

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
    </>
  );
}
