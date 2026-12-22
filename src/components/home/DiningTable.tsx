import Image from "next/image";
import Link from "next/link";
import { SectionHeader } from "@/components/layout/SectionHeader";
import { Rise } from "@/components/motion/Rise";
import { ArrowButton } from "@/components/primitives/LuxeButton";
import { getCafes } from "@/lib/content-db";

/**
 * "At the table" on the home page: the cafés we send people to.
 *
 * ## What used to be here
 *
 * Four arranged dinners — an alfresco grand dinner, a chef's table, a
 * market-to-kitchen evening and a thali — from `dining_experiences`. The
 * client asked for them to come off the home page and the cafés to go in
 * their place, under the same heading. The rows are untouched in the
 * database and `getDiningExperiences` still reads them; only this section
 * stopped asking. The previous version is in git history.
 *
 * ## Why the cards look like the homestay cards
 *
 * Asked for, and right: the section sits directly under the homestays, so
 * the same card — photograph, glass chip, name, one line, arrow — reads as
 * one family of "places we know" rather than a second design.
 *
 * The cafés are the client's own list with their own photographs, managed
 * in the admin under Cafés. They have no pages of their own, so each card
 * goes to the cafés section of the homestays page, where all four photos
 * of each can be flicked through.
 */
export async function DiningTable() {
  const cafes = await getCafes();
  if (cafes.length === 0) return null;

  return (
    <section className="relative bg-sand py-[var(--section-pad)]">
      <div className="u-container-wide">
        <SectionHeader
          eyebrow="At the table"
          title="Dinner is part of the trip"
          accent="Dinner"
          intro="The cafés we actually send people to in Guwahati — the short list we would give a guest, photographed by the people who run them."
          align="split"
          link={{ href: "/homestays#cafes", label: "All the cafés" }}
        />

        <Rise
          as="ul"
          stagger={0.09}
          className="mt-14 grid gap-6 sm:grid-cols-2 lg:mt-20 lg:grid-cols-4"
        >
          {cafes.slice(0, 4).map((cafe) => (
            <li key={cafe.slug}>
              <Link href="/homestays#cafes" className="group block h-full">
                <span className="relative block aspect-[3/2] overflow-hidden rounded-[var(--radius-card)] bg-shell">
                  {cafe.images[0] ? (
                    <Image
                      src={cafe.images[0]}
                      alt={cafe.alt}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 30vw"
                      className="u-media-push object-cover"
                    />
                  ) : null}
                  <span className="u-glass u-label absolute top-4 right-4 rounded-full px-3.5 py-1.5">
                    Café
                  </span>
                </span>

                <span className="mt-5 flex items-start justify-between gap-5">
                  <span className="min-w-0">
                    <span className="block text-22">{cafe.name}</span>
                    <span className="mt-1.5 line-clamp-2 block text-14 text-ink-soft">
                      {cafe.note}
                    </span>
                    <span className="u-label mt-4 block text-clay-ink">
                      {cafe.locality === "Guwahati"
                        ? "Guwahati"
                        : `${cafe.locality}, Guwahati`}
                    </span>
                  </span>
                  <ArrowButton tone="glass" className="size-10" />
                </span>
              </Link>
            </li>
          ))}
        </Rise>
      </div>
    </section>
  );
}
