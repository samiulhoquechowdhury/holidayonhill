import Link from "next/link";
import { rupees } from "@/lib/fleet";
import type { FleetFacts } from "@/lib/fleet-facts";
import { site } from "@/config/site";
import { ArrowDisc, WRAP } from "@/components/home/Parts";

/**
 * The homepage hero: an inset slab with the navigation floating on it.
 *
 * ## Why it pulls up under the nav
 *
 * `-mt-16` is the nav's height exactly — every nav pill is `h-12` inside an
 * `h-16 pt-4` header, fixed classes rather than content — so the slab
 * starts at the top of the window and the pills sit on the photograph. The
 * top padding then clears them. Change the nav's height and this number has
 * to change with it; that is the one coupling, and it is written down here
 * and in Nav.tsx.
 *
 * ## The photograph
 *
 * The featured bike's own hero shot from the admin. None uploaded, and the
 * slab is near-black with a lime glow rather than a stock motorcycle that is
 * not one of these bikes.
 *
 * ## The chips
 *
 * Arithmetic on the fleet, from `fleetFacts`. The layout this follows puts a
 * Google rating there; this business does not have one yet, and a rating
 * nobody gave is the claim most likely to be checked.
 */
export function Hero({
  facts,
  image,
  imageAlt,
}: {
  facts: FleetFacts;
  image: string | null;
  imageAlt: string;
}) {
  const chips = [
    facts.models > 0
      ? { k: `${facts.models}`, v: facts.models === 1 ? "Model" : "Models" }
      : null,
    facts.cheapest
      ? { k: rupees(facts.cheapest.pricePerDay), v: "A day, from" }
      : null,
    { k: "4 hrs", v: "Shortest hire" },
  ].filter((c): c is { k: string; v: string } => c !== null);

  return (
    <section className={`${WRAP} -mt-16`}>
      <div className="relative isolate overflow-hidden rounded-[var(--radius-slab)] bg-ink">
        {image ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- served
                from the API volume through the /media rewrite. */}
            <img
              src={image}
              alt={imageAlt}
              className="absolute inset-0 -z-10 size-full object-cover"
            />
            {/* Darkest bottom-left, where the words are. */}
            <div
              aria-hidden="true"
              className="absolute inset-0 -z-10 bg-linear-to-tr from-ink/95 via-ink/55 to-ink/10"
            />
          </>
        ) : (
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10"
            style={{
              background: [
                "radial-gradient(55rem 32rem at 88% -8%, color-mix(in oklab, var(--color-beep) 32%, transparent), transparent 62%)",
                "radial-gradient(40rem 26rem at -10% 110%, color-mix(in oklab, var(--color-ember) 14%, transparent), transparent 60%)",
              ].join(", "),
            }}
          />
        )}

        <div className="relative flex min-h-[44rem] flex-col px-6 pt-28 pb-8 sm:px-12 sm:pb-12 lg:min-h-[48.5rem] lg:px-16 lg:pt-32 lg:pb-14">
          {/* Chips — top right, as in the reference; a row on a phone. */}
          {chips.length > 0 ? (
            <dl className="order-last mt-10 flex flex-wrap gap-2 lg:absolute lg:top-28 lg:right-8 lg:order-none lg:mt-0 lg:w-28 lg:flex-col">
              {chips.map((chip, i) => (
                <div
                  key={chip.v}
                  className="rise rounded-[1rem] bg-paper/80 px-4 py-3 backdrop-blur-md"
                  style={{ animationDelay: `${300 + i * 80}ms` }}
                >
                  <dt className="tnum text-18 font-semibold text-ink">
                    {chip.k}
                  </dt>
                  <dd className="text-12 text-ink-soft">{chip.v}</dd>
                </div>
              ))}
            </dl>
          ) : null}

          <div className="mt-auto">
            <p className="rise eyebrow text-paper/80">
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-[var(--color-ember)]"
              />
              Self-drive bike rental in {site.city}, {site.state}
            </p>

            <div className="mt-5 grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
              <h1
                className="rise display text-[clamp(3.6rem,10.5vw,9.5rem)] text-paper"
                style={{ animationDelay: "80ms" }}
              >
                Ride the
                <br />
                Northeast
              </h1>
              <p
                className="rise max-w-[24rem] text-18 leading-snug text-paper/85 lg:mb-6 lg:text-[1.375rem]"
                style={{ animationDelay: "160ms" }}
              >
                Scooters, commuters and Royal Enfields, delivered to your door
                or Guwahati airport.
              </p>
            </div>

            <div
              className="rise mt-9 flex flex-wrap gap-3"
              style={{ animationDelay: "220ms" }}
            >
              <Link
                href="/fleet"
                className="press group inline-flex h-16 items-center gap-4 rounded-[var(--radius-pill)] bg-paper pr-2 pl-7 text-18 font-medium text-ink"
              >
                Book your ride
                <ArrowDisc className="size-12" />
              </Link>
              <Link
                href="/fleet"
                className="press inline-flex h-16 items-center rounded-[var(--radius-pill)] bg-paper/15 px-7 text-18 font-medium text-paper backdrop-blur-md hover:bg-paper/25"
              >
                Explore fleet
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
