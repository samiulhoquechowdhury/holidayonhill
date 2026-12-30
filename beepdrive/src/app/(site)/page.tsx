import type { Metadata } from "next";
import Link from "next/link";
import { getFleet, getStatus, CATEGORIES, rupees } from "@/lib/fleet";
import { describeStatus } from "@/lib/availability";
import { fleetFacts } from "@/lib/fleet-facts";
import { istToday } from "@/lib/dates";
import { LoadError } from "@/components/Bits";
import { Hero, type HeroChip } from "@/components/Hero";
import { FleetRail } from "@/components/home/FleetRail";
import { RoadStory } from "@/components/home/RoadStory";
import { WRAP } from "@/components/home/Parts";
import {
  ClosingCta,
  Destinations,
  Faq,
  Included,
  Marquee,
  SearchDock,
  Services,
  Steps,
} from "@/components/home/Sections";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export const dynamic = "force-dynamic";

/**
 * The homepage, as a ride: the hero, a band of facts, the search, the fleet
 * as a gallery you scroll through, a road opening out, where to go, how to
 * hire, the steps, what is included, questions, and the way out.
 *
 * Every figure on it is read from the fleet through `fleetFacts`, so a price
 * changed in the admin changes here too.
 */
export default async function HomePage() {
  const [result, statuses] = await Promise.all([getFleet(), getStatus()]);
  const fleet = result.ok ? result.data : [];
  const facts = fleetFacts(fleet);
  const kinds = CATEGORIES.filter((c) =>
    fleet.some((b) => b.category === c.value),
  ).map((c) => c.value);

  /* A featured bike's own uploaded shot leads the hero when there is one. */
  const heroBike =
    fleet.find((b) => b.featured && b.image) ?? fleet.find((b) => b.image);

  const chips: HeroChip[] = [
    facts.models > 0
      ? { k: `${facts.models}`, v: facts.models === 1 ? "Model" : "Models" }
      : null,
    facts.cheapest
      ? { k: rupees(facts.cheapest.pricePerDay), v: "A day, from" }
      : null,
    { k: "4 hrs", v: "Shortest hire" },
  ].filter((c): c is HeroChip => c !== null);

  /* Featured first, then the office's own order. */
  const rail = [
    ...fleet.filter((b) => b.featured),
    ...fleet.filter((b) => !b.featured),
  ];

  return (
    <>
      <Hero
        chips={chips}
        image={heroBike?.image ?? null}
        imageAlt={heroBike?.heroAlt ?? ""}
      />
      <Marquee facts={facts} />
      <SearchDock kinds={kinds} today={istToday()} />

      {!result.ok ? (
        <div className={`${WRAP} mt-24`}>
          <LoadError what="the fleet" message={result.error.message} />
        </div>
      ) : rail.length === 0 ? (
        <p className={`${WRAP} text-15 mt-24 text-center text-ink-soft`}>
          The fleet is being set up.{" "}
          <Link
            href="/contact"
            className="text-ink underline underline-offset-4"
          >
            Ask us what is available
          </Link>
          .
        </p>
      ) : (
        <FleetRail
          bikes={rail}
          live={Object.fromEntries(
            rail.map((b) => [b.slug, describeStatus(statuses.get(b.slug))]),
          )}
        />
      )}

      <RoadStory />
      <Destinations />
      <Services facts={facts} />
      <Steps facts={facts} />
      <Included facts={facts} />
      <Faq facts={facts} />
      <ClosingCta />
    </>
  );
}
