import type { Metadata } from "next";
import Link from "next/link";
import { getFleet, rupees, CATEGORIES } from "@/lib/fleet";
import { BikeCard } from "@/components/BikeCard";
import { Section, Button, LoadError } from "@/components/Bits";
import { Wordmark } from "@/components/Chrome";
import { Hero } from "@/components/Hero";
import { Reveal } from "@/components/Reveal";
import { site, hasRealPhone, phoneHref } from "@/config/site";
import { PLACES } from "@/lib/places";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export const dynamic = "force-dynamic";

/**
 * The homepage.
 *
 * ## Why the hero carries a real price and not a search widget
 *
 * The reference site puts a date-picker above the fold that does not appear
 * to be wired to anything. A control that looks like it searches and does not
 * is worse than no control: somebody fills it in, presses the button, and
 * learns the site is not to be trusted on the first interaction.
 *
 * So the hero does the one thing it can do honestly — states the cheapest
 * real rate, read from the fleet — and sends people to the fleet, where the
 * dates are asked on the bike they have chosen, which is the only place the
 * answer means anything.
 */
export default async function HomePage() {
  const result = await getFleet();
  const fleet = result.ok ? result.data : [];
  const categories = CATEGORIES.filter((c) =>
    fleet.some((b) => b.category === c.value),
  );

  /* Featured if the office said so, else the four cheapest. */
  const flagged = fleet.filter((b) => b.featured);
  const showcase = (flagged.length >= 3 ? flagged : fleet).slice(0, 6);

  /*
   * The hero photograph, if there is one.
   *
   * A featured bike's own hero shot, preferred over any other, because a
   * machine the office has chosen to feature is the one it wants seen. No
   * photograph uploaded yet means the slab falls back to its typographic
   * treatment rather than to a stock motorcycle — see the note in Hero.
   */
  const heroBike =
    fleet.find((b) => b.featured && b.image) ?? fleet.find((b) => b.image);
  const heroImage = heroBike?.image ?? null;
  const heroAlt = heroBike?.heroAlt ?? "";

  return (
    <>
      <Hero fleet={fleet} image={heroImage} imageAlt={heroAlt} />

      {/* --- The fleet ----------------------------------------------- */}
      <Reveal>
        <Section
          title="What we hire out"
          intro="Every one of these is in the yard today. The price is the price — the deposit is separate and it comes back."
        >
          {!result.ok ? (
            <LoadError what="the fleet" message={result.error.message} />
          ) : showcase.length === 0 ? (
            <p className="text-15 border-line-strong rounded-[var(--radius-card)] border border-dashed px-6 py-12 text-center text-ink-soft">
              The fleet is being set up.{" "}
              <Link href="/contact" className="underline underline-offset-4">
                Ask us what is available
              </Link>
              .
            </p>
          ) : (
            <>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {showcase.map((bike) => (
                  <BikeCard key={bike.id} bike={bike} />
                ))}
              </div>
              {fleet.length > showcase.length ? (
                <p className="mt-7">
                  <Button href="/fleet" tone="outline">
                    All {fleet.length} models
                  </Button>
                </p>
              ) : null}
            </>
          )}
        </Section>
      </Reveal>

      {/* --- Categories -----------------------------------------------
          Only with something to sort. An empty fleet left a heading over
          an empty grey band — a question the page then did not answer. */}
      {categories.length > 0 ? (
        <Reveal as="section" className="border-line border-y bg-shell">
          <div className="mx-auto max-w-6xl px-5 py-14">
            <h2 className="text-28 font-semibold">Not sure what you want?</h2>
            <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {categories.map((c) => {
                const inCategory = fleet.filter((b) => b.category === c.value);
                const from = Math.min(...inCategory.map((b) => b.pricePerDay));
                return (
                  <Link
                    key={c.value}
                    href={`/fleet?kind=${c.value}`}
                    className="lift border-line hover:border-line-strong rounded-[var(--radius-card)] border bg-paper p-5"
                  >
                    <h3 className="text-16 font-semibold">{c.label}</h3>
                    <p className="mt-1 text-14 text-ink-soft">{c.blurb}</p>
                    <p className="text-13 tnum mt-3 text-[var(--color-beep-ink)]">
                      From {rupees(from)} a day · {inCategory.length}{" "}
                      {inCategory.length === 1 ? "model" : "models"}
                    </p>
                  </Link>
                );
              })}
            </div>
          </div>
        </Reveal>
      ) : null}

      {/* --- How it works ---------------------------------------------- */}
      <Reveal>
        <Section title="Four steps, and one of them is riding">
          <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                n: "01",
                t: "Pick a bike",
                d: "Day rate, deposit and kilometre allowance are all on the page. No asking for a quote.",
              },
              {
                n: "02",
                t: "Say when",
                d: "Four hours is the shortest hire. The price updates as you change the dates.",
              },
              {
                n: "03",
                t: "We bring it",
                d: "To your door, your hotel or the airport. Licence and Aadhaar checked on the spot.",
              },
              {
                n: "04",
                t: "Bring it back",
                d: "Same fuel level, same place unless you say otherwise. Deposit returned.",
              },
            ].map((step) => (
              <li
                key={step.n}
                className="lift border-line hover:border-line-strong rounded-[var(--radius-card)] border bg-paper p-5"
              >
                <p className="text-13 tnum font-semibold text-[var(--color-beep-ink)]">
                  {step.n}
                </p>
                <h3 className="mt-2 text-16 font-semibold">{step.t}</h3>
                <p className="mt-1.5 text-14 text-ink-soft">{step.d}</p>
              </li>
            ))}
          </ol>
        </Section>
      </Reveal>

      {/* --- Where to go ----------------------------------------------- */}
      <Reveal as="section" className="border-line border-y bg-shell">
        <div className="mx-auto max-w-6xl px-5 py-14">
          <h2 className="text-28 font-semibold">Worth the ride</h2>
          <p className="text-15 mt-2 max-w-2xl text-ink-soft">
            Distances from Guwahati, and roughly how long they take on a bike
            rather than in a car.
          </p>
          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PLACES.slice(0, 4).map((place) => (
              <div
                key={place.name}
                className="lift border-line hover:border-line-strong rounded-[var(--radius-card)] border bg-paper p-5"
              >
                <h3 className="text-16 font-semibold">{place.name}</h3>
                <p className="text-13 tnum mt-1 text-ink-soft">
                  {place.km} km · {place.hours}
                </p>
                <p className="mt-2 text-14 text-ink-soft">{place.note}</p>
              </div>
            ))}
          </div>
          <p className="mt-7">
            <Button href="/places" tone="outline">
              All of them, with the permit rules
            </Button>
          </p>
        </div>
      </Reveal>

      {/* --- Close ------------------------------------------------------ */}
      <Reveal>
        <Section>
          <div className="border-line rounded-[var(--radius-card)] border bg-ink px-6 py-12 text-center sm:px-12">
            <p className="sm:text-40 text-28 font-semibold text-paper">
              <Wordmark className="text-paper [&>span]:text-[var(--color-beep)]" />
            </p>
            <p className="mx-auto mt-4 max-w-md text-16 text-paper/70">
              Pick a bike, say when, and we will have it outside.
            </p>
            <p className="mt-7 flex flex-wrap justify-center gap-3">
              <Link
                href="/fleet"
                className="press text-15 rounded-[var(--radius-pill)] bg-[var(--color-beep)] px-6 py-3 font-medium text-[var(--color-beep-ink)] hover:opacity-90"
              >
                See the fleet
              </Link>
              {hasRealPhone ? (
                <a
                  href={phoneHref}
                  className="press text-15 rounded-[var(--radius-pill)] border border-paper/25 px-6 py-3 font-medium text-paper hover:bg-paper/10"
                >
                  Call {site.contact.phone}
                </a>
              ) : (
                <Link
                  href="/contact"
                  className="press text-15 rounded-[var(--radius-pill)] border border-paper/25 px-6 py-3 font-medium text-paper hover:bg-paper/10"
                >
                  Get in touch
                </Link>
              )}
            </p>
          </div>
        </Section>
      </Reveal>
    </>
  );
}
