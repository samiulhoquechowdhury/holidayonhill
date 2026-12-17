import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { PageHero } from "@/components/layout/PageHero";
import { SectionShell } from "@/components/layout/SectionShell";
import { Reveal } from "@/components/layout/Reveal";
import { Eyebrow } from "@/components/primitives/Eyebrow";
import { Chip } from "@/components/primitives/Chip";
import { LuxeButtonLink } from "@/components/primitives/LuxeButton";
import { Price } from "@/components/currency/Price";
import { getCampsites, getDestinations } from "@/lib/content-db";
import type { Campsite } from "@/content/campsites";

export const metadata: Metadata = {
  alternates: { canonical: "/campsites" },
  title: "Campsites",
  description:
    "Ground we camp on across the eight states — a high meadow in Nagaland, a river bank in Meghalaya, forest edge in Assam. What the ground is, how far you carry your kit, and what is not there.",
};

/**
 * Campsites.
 *
 * ## The empty state is the normal one, not an error
 *
 * These rows seed as drafts, because publishing one asserts that a real
 * piece of ground exists and that you may pitch on it. So for a while this
 * page has nothing on it, and that has to read as deliberate rather than
 * broken — it says what is coming and points at the page where somebody can
 * offer ground, which is the useful thing to do with a reader who came
 * looking for camping and found none.
 *
 * ## Why what is *missing* is on the card
 *
 * Every other card on this site sells. This one warns: the facilities line
 * says "nothing — bring everything" where the list is empty, because the
 * difference between a site with water and a site without is the whole of
 * the planning, and finding out on arrival at dusk is the failure mode.
 *
 * ## Permits come from the state
 *
 * There is no permit flag on a campsite. Whether an Inner Line Permit is
 * needed is a fact about the state, held once on `destinations`, and read
 * here through it — see the note on the table.
 */
export default async function CampsitesPage() {
  const [sites, destinations] = await Promise.all([
    getCampsites(),
    getDestinations(),
  ]);

  const stateName = new Map(destinations.map((d) => [d.slug, d.name]));
  const needsPermit = new Set(
    destinations.filter((d) => d.requiresILP).map((d) => d.slug),
  );

  return (
    <>
      <PageHero
        eyebrow="Campsites"
        title="Ground worth carrying a tent to"
        accent="Ground"
        intro="A high meadow on the Manipur line, a river bank you can see the bottom of, forest edge under the Arunachal hills. What the ground is, how far it is from the vehicle, and — the part that matters — what is not there."
        tint="sand"
        region="nagaland"
      />

      {sites.length === 0 ? (
        <SectionShell tint="paper">
          <div className="max-w-xl">
            <Eyebrow tone="sage">Not yet</Eyebrow>
            <h2 className="mt-6 font-display text-36 leading-[var(--leading-display)]">
              We are still checking these.
            </h2>
            <p className="mt-5 text-18 text-ink-soft">
              A campsite on this page is a promise that the ground is real and
              that you may pitch on it, so each one is checked by somebody who
              knows the place before it appears here. None have cleared that
              yet.
            </p>
            <p className="mt-5 text-16 text-ink-soft">
              In the meantime, camping can be built into any trip we plan — say
              so when you tell us what you have in mind.
            </p>
            <div className="mt-10 flex flex-wrap gap-3">
              <LuxeButtonLink href="/destinations#plan">
                Plan a trip
              </LuxeButtonLink>
              <LuxeButtonLink
                href="/partner?kind=campsite#offer"
                variant="ghost"
              >
                I have ground to offer
              </LuxeButtonLink>
            </div>
          </div>
        </SectionShell>
      ) : (
        <SectionShell tint="paper">
          <ul className="grid gap-12 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
            {sites.map((site, index) => (
              <li key={site.slug}>
                <Reveal delay={Math.min(index, 3) * 0.05}>
                  <CampsiteCard
                    site={site}
                    stateName={stateName.get(site.state) ?? site.state}
                    needsPermit={needsPermit.has(site.state)}
                  />
                </Reveal>
              </li>
            ))}
          </ul>

          <p className="mt-16 max-w-xl text-16 text-ink-soft">
            Know ground that belongs on this list?{" "}
            <Link href="/partner?kind=campsite#offer" className="u-link">
              Tell us about it
            </Link>
            .
          </p>
        </SectionShell>
      )}
    </>
  );
}

function CampsiteCard({
  site,
  stateName,
  needsPermit,
}: {
  site: Campsite;
  stateName: string;
  needsPermit: boolean;
}) {
  return (
    <article className="group flex h-full flex-col">
      <Link
        href={`/campsites/${site.slug}`}
        className="flex h-full flex-col focus-visible:outline-none"
      >
        <span className="relative block aspect-[4/3] w-full overflow-hidden rounded-[var(--radius-media)]">
          {/*
           * No stock photograph stands in for a real place. Until somebody
           * places a picture of this ground, the card shows its own tint —
           * `next/image` throws on an empty src, so this is also what keeps
           * an unillustrated row from taking the page down.
           */}
          {site.image ? (
            <Image
              src={site.image}
              alt={site.heroAlt || `${site.name} campsite`}
              fill
              sizes="(max-width: 640px) 100vw, 380px"
              className="object-cover transition-transform duration-[var(--dur-image)] ease-brand motion-safe:group-hover:scale-[1.04]"
            />
          ) : (
            <span className="absolute inset-0 bg-shell" />
          )}
        </span>

        <span className="u-label mt-5 block text-ink-faint">
          {site.locality} · {stateName}
        </span>
        <h2 className="mt-2 font-display text-28 leading-[var(--leading-display)] group-hover:underline group-hover:underline-offset-4">
          {site.name}
        </h2>
        <p className="mt-2 flex-1 text-16 text-ink-soft">{site.strapline}</p>

        <span className="mt-4 flex flex-wrap gap-2">
          <Chip>{site.ground}</Chip>
          {site.altitude ? (
            <Chip>{site.altitude.toLocaleString("en-IN")} m</Chip>
          ) : null}
          {needsPermit ? <Chip tone="ember">Permit state</Chip> : null}
        </span>

        <span className="mt-5 block border-t border-[var(--ink-hairline)] pt-4">
          {/*
           * The warning, not the sell. An empty facilities list is the
           * common case and the one worth stating in words.
           */}
          <span className="u-label block text-ink-faint">
            {site.facilities.length === 0
              ? "Nothing on site — bring everything"
              : site.facilities.slice(0, 3).join(" · ")}
          </span>
          <span className="u-num u-label mt-2 block text-clay-ink">
            {site.fromPrice === null ? (
              "Ask us"
            ) : (
              <>
                From <Price rupees={site.fromPrice} /> a night
              </>
            )}
          </span>
        </span>
      </Link>
    </article>
  );
}
