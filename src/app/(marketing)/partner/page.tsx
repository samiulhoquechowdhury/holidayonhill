import type { Metadata } from "next";
import { PageHero } from "@/components/layout/PageHero";
import { SectionShell } from "@/components/layout/SectionShell";
import { SectionHeader } from "@/components/layout/SectionHeader";
import { Reveal } from "@/components/layout/Reveal";
import { Eyebrow } from "@/components/primitives/Eyebrow";
import { getSiteCopy } from "@/lib/content-db";
import { PARTNER_KINDS } from "./kinds";
import { PartnerForm } from "./PartnerForm";

export const metadata: Metadata = {
  alternates: { canonical: "/partner" },
  title: "Partner with us",
  description:
    "Homestays, guides, drivers, kitchens and campsites across the eight states of Northeast India. What we look for, and what we pay.",
};

/**
 * The supply side of the business, asked for directly.
 *
 * ## Who this page is for
 *
 * Not travellers. Everything else on this site addresses somebody deciding
 * where to go; this addresses somebody who owns the thing they would go to.
 * That is why it reads differently — it leads with what we pay and what we
 * will not ask for, because those are the two questions a houseowner who has
 * been approached by an aggregator before is actually asking.
 *
 * ## Why the terms are on the page and not behind the form
 *
 * "You set your own rates", "we pay within a week", "no exclusivity" are the
 * reasons to fill the form in. Putting them after it would mean asking for
 * somebody's details before telling them what the deal is, which is the
 * thing that makes these pages feel like lead capture.
 *
 * No percentages, though — the commission is negotiated per partner and a
 * figure printed here would be a promise made to somebody we have not met.
 *
 * ## `?kind=` and the cards
 *
 * Each card deep-links to the form with its kind pre-selected. That is six
 * fewer taps on a phone and, more usefully, it means the thing they read is
 * the thing the office receives — the cards and the select are one list, so
 * they cannot drift. See `kinds.ts`.
 */
export default async function PartnerPage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string }>;
}) {
  const { kind } = await searchParams;
  const copy = await getSiteCopy();

  return (
    <>
      <PageHero
        eyebrow="Partner with us"
        title="We cannot run this without you"
        accent="you"
        intro="Every house, guide, bike and kitchen on this site belongs to somebody who lives where we send people. If that is you, this is how to say so."
        tint="sand"
        region="meghalaya"
      />

      <SectionShell tint="paper">
        <div className="grid gap-12 lg:grid-cols-[1.1fr_1fr] lg:gap-20">
          <Reveal>
            <p className="text-22 text-ink-soft">
              We are not an aggregator with a map of the Northeast on it. The
              trips are built around specific people in specific villages, and
              the limit on how much we can run is how many of those people we
              know.
            </p>
            <p className="mt-6 max-w-prose text-16 text-ink-soft">
              So this is a real request rather than a form on a page. If you
              have a room, a vehicle, a kitchen or a piece of ground, and you
              are somewhere in the eight states, we would like to come and see
              it.
            </p>
          </Reveal>

          <Reveal delay={0.08}>
            <div className="rounded-[var(--radius-card)] border border-[var(--ink-hairline)] p-7">
              <Eyebrow tone="sage">What we will not do</Eyebrow>
              <ul className="mt-5 flex flex-col gap-4 text-16 text-ink-soft">
                {[
                  "Ask you to discount your own rates to be listed.",
                  "Ask for exclusivity, or stop you taking your own bookings.",
                  "Pay you at the end of the season instead of after the trip.",
                  "Send anyone to you that we have not briefed first.",
                ].map((line) => (
                  <li key={line} className="flex gap-3">
                    <span aria-hidden="true" className="text-sage-ink">
                      —
                    </span>
                    {line}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>
      </SectionShell>

      <SectionShell tint="shell">
        <SectionHeader
          eyebrow="What we are looking for"
          title="Six ways to work with us"
          intro="Pick whichever is closest. If what you have is none of these and you think it belongs on a trip, say so anyway — half of what we run started that way."
          align="split"
        />

        <ul className="mt-14 grid gap-10 sm:grid-cols-2 lg:mt-20 lg:grid-cols-3 lg:gap-8">
          {PARTNER_KINDS.map((item, index) => (
            <li key={item.id}>
              <Reveal delay={Math.min(index, 3) * 0.05}>
                <article className="flex h-full flex-col border-t border-[var(--ink-hairline)] pt-6">
                  <h3 className="font-display text-28 leading-[var(--leading-display)]">
                    {item.label}
                  </h3>
                  <p className="mt-3 flex-1 text-16 text-ink-soft">
                    {item.copy}
                  </p>
                  <p className="mt-5 text-14 text-sage-ink">{item.terms}</p>
                  {/*
                   * A real link, to this page's own form, with the kind
                   * already chosen. Not a button that does nothing and not
                   * a card that looks clickable and is not.
                   */}
                  <a
                    href={`?kind=${item.id}#offer`}
                    className="mt-6 inline-flex min-h-11 items-center text-14 underline decoration-[var(--ink-hairline-strong)] underline-offset-8 hover:decoration-current"
                  >
                    Offer this
                  </a>
                </article>
              </Reveal>
            </li>
          ))}
        </ul>
      </SectionShell>

      <SectionShell
        tint="paper"
        id="offer"
        /* Clears the fixed header so the jump from a card lands on the
           heading rather than under the bar. */
        className="scroll-mt-[var(--header-h)]"
      >
        <SectionHeader
          eyebrow="Tell us about it"
          title="What you have"
          intro="Six fields. Everything else is a conversation, and it starts sooner if this does not try to be the whole of it."
          align="split"
        />
        <div className="mt-12">
          <PartnerForm
            contact={{ email: copy.contact.email, phone: copy.contact.phone }}
            initialKind={kind ?? ""}
          />
        </div>
      </SectionShell>
    </>
  );
}
