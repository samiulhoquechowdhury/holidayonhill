import Link from "next/link";
import { rupees, type Bike } from "@/lib/fleet";
import { site } from "@/config/site";

/**
 * The inset slab at the top of the homepage.
 *
 * ## Why it is a rounded card and not a full-bleed band
 *
 * Insetting it leaves a margin of page around the dark block, which does
 * two things: it makes the floating nav above it read as floating — there
 * is something for it to float over — and it stops the hero from looking
 * like a browser chrome bar on a laptop, which a full-bleed dark strip at
 * this height always does.
 *
 * ## Why there may be no photograph
 *
 * A hero photograph here would have to be a stock motorcycle, and a stock
 * motorcycle is not one of these bikes. So instead of shipping a picture of
 * a machine the business does not own, the slab is typographic by default
 * and picks up a *real* photograph the moment one exists: `image` is the
 * hero shot of the featured bike, uploaded through the same admin media
 * library the rest of the catalogue uses. Nothing new to wire, no file to
 * remember to replace, and the fallback is a deliberate design rather than
 * a gap where an image should be.
 *
 * ## Why the figures are read rather than written
 *
 * The reference sites put "4.9★ Google rating" and "23+ cars" in this
 * position. Both are claims. The chips here are arithmetic on the fleet
 * that is actually in the database — if a bike is added or a price changes,
 * they change, and they cannot drift into being untrue.
 */
export function Hero({
  fleet,
  image,
  imageAlt,
}: {
  fleet: Bike[];
  image: string | null;
  imageAlt: string;
}) {
  const cheapest = fleet.length
    ? Math.min(...fleet.map((b) => b.pricePerDay))
    : null;
  const machines = fleet.reduce((n, b) => n + b.unitsTotal, 0);

  const chips = [
    machines > 0
      ? { k: `${machines}`, v: machines === 1 ? "machine" : "machines" }
      : null,
    cheapest !== null ? { k: rupees(cheapest), v: "a day, from" } : null,
    { k: "4 hrs", v: "shortest hire" },
  ].filter((c): c is { k: string; v: string } => c !== null);

  return (
    <section className="px-3 pt-3 sm:px-5 sm:pt-4">
      <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[var(--radius-slab)] bg-ink">
        {/* The photograph, when the office has uploaded one. */}
        {image ? (
          /* eslint-disable-next-line @next/next/no-img-element -- served
             from the API's volume through the /media rewrite, so Next's
             optimiser would have to round-trip it for no benefit. */
          <img
            src={image}
            alt={imageAlt}
            className="absolute inset-0 size-full object-cover opacity-55"
          />
        ) : (
          /*
           * No photograph: a lime glow bled off the top-right corner, so
           * the slab has somewhere for the eye to go. Pure gradient — no
           * request, nothing to fail, and it cannot be the wrong bike.
           */
          <div
            aria-hidden="true"
            className="absolute inset-0 opacity-[0.22]"
            style={{
              background:
                "radial-gradient(60rem 30rem at 85% -10%, var(--color-beep), transparent 60%)",
            }}
          />
        )}

        {/*
          The scrim, over a photograph only.

          Darkest on the left where the words are, thinning to the right
          where the bike would be — the same arrangement as the reference,
          where the car carries the right half and the headline owns the
          left. Without a photograph the slab is already near-black and
          needs no scrim; laying one over the lime glow would hide the only
          thing there to see.
        */}
        {image ? (
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-linear-to-r from-ink via-ink/80 to-ink/30"
          />
        ) : null}

        <div className="relative px-6 py-16 sm:px-12 sm:py-24 lg:px-16 lg:py-28">
          <p className="rise flex items-center gap-2.5 text-12 font-medium tracking-[0.14em] text-paper/70 uppercase">
            <span
              aria-hidden="true"
              className="size-1.5 rounded-full bg-[var(--color-beep)]"
            />
            Self-drive two-wheelers in {site.city}, {site.state}
          </p>

          <h1
            className="rise text-56 sm:text-72 lg:text-96 mt-6 max-w-[14ch] font-semibold text-balance text-paper"
            style={{ animationDelay: "80ms" }}
          >
            Ride the
            <br />
            Northeast
          </h1>

          <div className="mt-8 flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between">
            <div className="rise max-w-md" style={{ animationDelay: "160ms" }}>
              <p className="text-16 text-paper/70 sm:text-18">
                Scooters, commuters and Royal Enfields, by the day or by the
                month. Delivered to your door, your hotel or Guwahati airport.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/fleet"
                  className="press group text-15 inline-flex items-center gap-3 rounded-[var(--radius-pill)] bg-paper py-2 pr-2 pl-6 font-medium text-ink hover:opacity-90"
                >
                  Book your ride
                  <span
                    aria-hidden="true"
                    className="inline-flex size-9 items-center justify-center rounded-full bg-[var(--color-beep)] transition-transform duration-[var(--t-med)] ease-[var(--ease-spring)] group-hover:rotate-45"
                  >
                    <ArrowIcon />
                  </span>
                </Link>

                <Link
                  href="/how-it-works"
                  className="press text-15 inline-flex items-center rounded-[var(--radius-pill)] border border-paper/25 px-6 py-3.5 font-medium text-paper hover:bg-paper/10"
                >
                  How it works
                </Link>
              </div>
            </div>

            {/*
              The chips. A row that wraps on a phone and a column on a wide
              screen, which is where the reference puts them — stacked
              against the right edge, clear of the headline.
            */}
            {chips.length > 0 ? (
              <dl className="flex flex-wrap gap-2.5 lg:flex-col lg:items-end">
                {chips.map((chip, i) => (
                  <div
                    key={chip.v}
                    className="rise rounded-[var(--radius-input)] border border-paper/15 bg-paper/10 px-4 py-2.5 backdrop-blur-sm"
                    style={{ animationDelay: `${240 + i * 70}ms` }}
                  >
                    <dt className="tnum text-18 font-semibold text-paper">
                      {chip.k}
                    </dt>
                    <dd className="text-12 text-paper/60">{chip.v}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}

function ArrowIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-4 text-ink"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M7 17 17 7M9 7h8v8" />
    </svg>
  );
}
