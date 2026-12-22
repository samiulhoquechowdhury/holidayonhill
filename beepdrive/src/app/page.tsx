import type { Metadata } from "next";
import Link from "next/link";
import { getFleet, CATEGORIES } from "@/lib/fleet";
import { fleetFacts } from "@/lib/fleet-facts";
import { istToday } from "@/lib/dates";
import { LoadError } from "@/components/Bits";
import { Hero } from "@/components/Hero";
import { Reveal } from "@/components/Reveal";
import { HeroBento } from "@/components/home/HeroBento";
import { FleetCarousel } from "@/components/home/FleetCarousel";
import { Accent, Eyebrow, Heading, WRAP } from "@/components/home/Parts";
import {
  ClosingCta,
  Destinations,
  Faq,
  Included,
  Services,
  Steps,
} from "@/components/home/Sections";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export const dynamic = "force-dynamic";

/**
 * The homepage.
 *
 * Laid out after the self-drive rental sites customers in Guwahati already
 * know — hero, a search, the fleet as a fan of cards, destinations, ways to
 * hire, steps, questions — in BeepDrive's own black and lime.
 *
 * Every figure on it is read from the fleet through `fleetFacts`, so a price
 * changed in the admin changes here too. Where those sites show ratings,
 * review quotes and an offer, this shows what the business can stand behind:
 * the deposit, the helmets, the kilometre allowance and the real weekly
 * saving.
 */
export default async function HomePage() {
  const result = await getFleet();
  const fleet = result.ok ? result.data : [];
  const facts = fleetFacts(fleet);
  const kinds = CATEGORIES.filter((c) =>
    fleet.some((b) => b.category === c.value),
  ).map((c) => c.value);

  /*
   * The hero photograph: a featured bike's own shot if there is one, else
   * any bike's. None uploaded yet means the slab uses its typographic
   * treatment rather than a stock motorcycle.
   */
  const heroBike =
    fleet.find((b) => b.featured && b.image) ?? fleet.find((b) => b.image);

  /* Featured first, then the office's own order. */
  const carousel = [
    ...fleet.filter((b) => b.featured),
    ...fleet.filter((b) => !b.featured),
  ];

  return (
    <>
      <Hero
        facts={facts}
        image={heroBike?.image ?? null}
        imageAlt={heroBike?.heroAlt ?? ""}
      />

      <HeroBento facts={facts} kinds={kinds} today={istToday()} />

      {/* --- The fleet ------------------------------------------------- */}
      <Reveal as="section" className={`${WRAP} mt-24`}>
        <div className="px-2 text-center sm:px-4">
          <Eyebrow className="justify-center">Our fleet</Eyebrow>
          <Heading className="mx-auto mt-4 max-w-3xl">
            Scooters to <Accent>Royal Enfields</Accent>
          </Heading>
        </div>
        <div className="mt-10 overflow-hidden">
          {!result.ok ? (
            <LoadError what="the fleet" message={result.error.message} />
          ) : carousel.length === 0 ? (
            <p className="border-line-strong text-15 mx-auto max-w-lg rounded-[var(--radius-card)] border border-dashed px-6 py-12 text-center text-ink-soft">
              The fleet is being set up.{" "}
              <Link href="/contact" className="underline underline-offset-4">
                Ask us what is available
              </Link>
              .
            </p>
          ) : (
            <FleetCarousel bikes={carousel} />
          )}
        </div>
      </Reveal>

      <Destinations />
      <Services facts={facts} />
      <Steps facts={facts} />
      <Included facts={facts} />
      <Faq facts={facts} />
      <ClosingCta />
    </>
  );
}
