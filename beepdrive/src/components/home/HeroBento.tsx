import Link from "next/link";
import { rupees, type Category } from "@/lib/fleet";
import type { FleetFacts } from "@/lib/fleet-facts";
import { SearchForm } from "@/components/SearchForm";
import { ArrowDisc, IconDisc, WRAP } from "./Parts";

/**
 * The three cards under the hero.
 *
 * The layout this follows has an offer, a search box and an airport card
 * here. The offer it shows is a free gift on long trips; this business has
 * not made one. What it does genuinely have is weekly and monthly rates, so
 * that is the offer card — with the saving worked out from the prices
 * rather than written, and a ladder showing one real bike at all three.
 */
export function HeroBento({
  facts,
  kinds,
  today,
}: {
  facts: FleetFacts;
  kinds: Category[];
  today: string;
}) {
  return (
    <section className={`${WRAP} mt-3`}>
      <div className="grid gap-3 lg:grid-cols-[1fr_2fr_1fr]">
        <RatesCard facts={facts} />

        <div className="rounded-[var(--radius-slab)] bg-paper p-5 sm:p-7">
          <h2 className="display text-center text-[clamp(1.75rem,2.6vw,2.25rem)]">
            Plan your next ride
          </h2>
          <div className="mt-5">
            <SearchForm kinds={kinds} today={today} />
          </div>
        </div>

        <AirportCard />
      </div>
    </section>
  );
}

function RatesCard({ facts }: { facts: FleetFacts }) {
  const bike = facts.ladder;
  return (
    <Link
      href="/fleet"
      className="lift group flex flex-col rounded-[var(--radius-slab)] bg-paper p-5 sm:p-7"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 className="display text-[clamp(1.6rem,2.2vw,2rem)] leading-[1.05]">
          {facts.bestWeeklySaving !== null
            ? `Up to ${facts.bestWeeklySaving}% off by the week`
            : "Day, week or month"}
        </h2>
        <ArrowDisc />
      </div>

      {/* One bike, three rates — the saving shown rather than claimed. */}
      {bike ? (
        <dl className="mt-auto grid gap-1.5 pt-6">
          {[
            { k: "A day", v: bike.pricePerDay, per: null },
            {
              k: "A week",
              v: bike.pricePerWeek!,
              per: Math.round(bike.pricePerWeek! / 7),
            },
            {
              k: "A month",
              v: bike.pricePerMonth!,
              per: Math.round(bike.pricePerMonth! / 30),
            },
          ].map((row) => (
            <div
              key={row.k}
              className="bg-canvas flex items-baseline justify-between rounded-[0.9rem] px-4 py-2.5"
            >
              <dt className="text-14 text-ink-soft">{row.k}</dt>
              <dd className="tnum text-15 font-semibold">
                {rupees(row.v)}
                {row.per !== null ? (
                  <span className="ml-1.5 text-12 font-normal text-ink-soft">
                    {rupees(row.per)}/day
                  </span>
                ) : null}
              </dd>
            </div>
          ))}
          <p className="mt-1 text-12 text-ink-soft">{bike.name}</p>
        </dl>
      ) : (
        <p className="mt-auto pt-6 text-14 text-ink-soft">
          Longer hires are priced lower per day. See the rates on each bike.
        </p>
      )}
    </Link>
  );
}

/**
 * The airport card's orbit: a route traced round a scooter.
 *
 * Drawn, not photographed, and purely decorative — the words carry the
 * meaning, so the whole drawing is hidden from screen readers.
 */
function AirportCard() {
  return (
    <Link
      href="/how-it-works"
      className="lift group relative flex min-h-[15rem] flex-col overflow-hidden rounded-[var(--radius-slab)] bg-paper p-5 sm:p-7"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 240 240"
        className="text-line-strong absolute -top-6 -right-10 size-64"
      >
        <circle
          cx="120"
          cy="120"
          r="110"
          fill="none"
          stroke="currentColor"
          strokeDasharray="4 6"
        />
        <circle
          cx="120"
          cy="120"
          r="70"
          fill="none"
          stroke="currentColor"
          strokeDasharray="4 6"
        />
        {/* The plane, on the outer ring. */}
        <g
          transform="translate(150 34) rotate(35)"
          className="text-[var(--color-ember)]"
          fill="currentColor"
        >
          <path d="M0 -12 3 -3 13 2 13 5 3 3 2 10 6 13 6 15 0 13 -6 15 -6 13 -2 10 -3 3 -13 5 -13 2 -3 -3Z" />
        </g>
        {/* The scooter, at the centre. */}
        <g
          transform="translate(108 108)"
          fill="none"
          stroke="var(--color-ink)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="4" cy="18" r="3.5" />
          <circle cx="21" cy="18" r="3.5" />
          <path d="M7.5 18H17l2.5-8H15M16 3h3l2 7M7.5 18 10 12h5" />
        </g>
      </svg>

      <IconDisc className="relative bg-[var(--color-beep)] text-ink">
        <svg
          viewBox="0 0 24 24"
          className="size-5"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M2.5 19h19v2h-19zM22.07 9.64c-.21-.8-1.04-1.28-1.84-1.06L14.92 10 8 3.57 6.07 4.08l4.14 7.17-4.97 1.33-1.97-1.54-1.45.39 1.82 3.16.77 1.33 1.6-.43 5.31-1.42 4.35-1.16L21 11.49c.81-.23 1.28-1.05 1.07-1.85Z" />
        </svg>
      </IconDisc>

      <div className="relative mt-auto pt-16">
        <h2 className="display text-[clamp(1.6rem,2.2vw,2rem)] leading-[1.05]">
          Airport pickup
          <br />& drop
        </h2>
        <p className="mt-2 text-14 text-ink-soft">
          Your bike waiting at LGBI Airport, Guwahati
        </p>
      </div>
    </Link>
  );
}
