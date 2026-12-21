import type { Metadata } from "next";
import Link from "next/link";
import { getFleet, CATEGORIES, rupees } from "@/lib/fleet";
import { BikeCard } from "@/components/BikeCard";
import { PageHead, LoadError } from "@/components/Bits";

export const metadata: Metadata = {
  title: "The fleet",
  description:
    "Every two-wheeler we hire out in Guwahati — scooters, commuters, Royal Enfields and adventure bikes — with the day rate and the deposit on each.",
  alternates: { canonical: "/fleet" },
};

/* Live prices and live availability. Never pre-rendered. */
export const dynamic = "force-dynamic";

/**
 * Everything we hire out.
 *
 * ## The filter is a link, not a control
 *
 * Each category is a URL. That makes a filtered fleet something a customer
 * can send to a friend or we can send in a reply, and it means the page
 * filters with no JavaScript at all — which matters on the connection this
 * site is actually opened on.
 */
export default async function FleetPage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string }>;
}) {
  const sp = await searchParams;
  const result = await getFleet();

  if (!result.ok) {
    return (
      <>
        <PageHead title="The fleet" />
        <div className="mx-auto max-w-6xl px-5 pb-12">
          <LoadError what="the fleet" message={result.error.message} />
        </div>
      </>
    );
  }

  const all = result.data;
  const active = CATEGORIES.find((c) => c.value === sp.kind)?.value ?? null;
  const bikes = active ? all.filter((b) => b.category === active) : all;

  /* Only offer a category that has something in it. */
  const present = CATEGORIES.filter((c) =>
    all.some((b) => b.category === c.value),
  );

  const cheapest = all.length
    ? Math.min(...all.map((b) => b.pricePerDay))
    : null;

  return (
    <>
      <PageHead
        eyebrow="Guwahati"
        title="The fleet"
        intro={
          cheapest === null
            ? "Everything we hire out, with the day rate and the deposit on each."
            : `Everything we hire out, from ${rupees(cheapest)} a day. Prices include the helmet and the paperwork — the deposit comes back when the bike does.`
        }
      />

      <div className="mx-auto max-w-6xl px-5">
        <nav aria-label="Filter by kind" className="flex flex-wrap gap-2">
          <Link
            href="/fleet"
            aria-current={active === null ? "page" : undefined}
            className={chip(active === null)}
          >
            Everything
            <span className="tnum text-ink-faint"> {all.length}</span>
          </Link>
          {present.map((c) => (
            <Link
              key={c.value}
              href={`/fleet?kind=${c.value}`}
              aria-current={active === c.value ? "page" : undefined}
              className={chip(active === c.value)}
            >
              {c.label}
              <span className="tnum text-ink-faint">
                {" "}
                {all.filter((b) => b.category === c.value).length}
              </span>
            </Link>
          ))}
        </nav>

        {active ? (
          <p className="mt-4 text-14 text-ink-soft">
            {CATEGORIES.find((c) => c.value === active)?.blurb}
          </p>
        ) : null}

        {bikes.length === 0 ? (
          <p className="text-15 border-line-strong mt-10 rounded-[var(--radius-card)] border border-dashed px-6 py-12 text-center text-ink-soft">
            Nothing in the fleet yet.{" "}
            <Link href="/contact" className="underline underline-offset-4">
              Ask us what we have
            </Link>{" "}
            — the list here is what is ready to hire today.
          </p>
        ) : (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {bikes.map((bike) => (
              <BikeCard key={bike.id} bike={bike} />
            ))}
          </div>
        )}

        <p className="mt-10 rounded-[var(--radius-card)] bg-shell px-5 py-4 text-14 text-ink-soft">
          Looking for something that is not here — a second bike for the same
          dates, a longer hire, or a model we do not list?{" "}
          <Link
            href="/contact"
            className="underline underline-offset-4 hover:text-ink"
          >
            Tell us what you need
          </Link>
          .
        </p>
      </div>
    </>
  );
}

function chip(active: boolean): string {
  return [
    "text-14 rounded-full border px-3.5 py-1.5 font-medium transition-colors",
    active
      ? "border-ink bg-ink text-paper"
      : "border-line-strong text-ink-soft hover:bg-sunken hover:text-ink",
  ].join(" ");
}
