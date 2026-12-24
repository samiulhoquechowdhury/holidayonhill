import Image from "next/image";
import Link from "next/link";
import { SectionHeader } from "@/components/layout/SectionHeader";
import { Rise } from "@/components/motion/Rise";
import { ArrowButton } from "@/components/primitives/LuxeButton";
import { TextLink } from "@/components/primitives/Button";
import { getCafes, getDiningExperiences } from "@/lib/content-db";

/**
 * "At the table" on the home page: the cafés we send people to.
 *
 * ## What used to be here
 *
 * Four arranged-dinner cards with names and copy. The client kept the
 * heading and the two big photographs and dropped the cards' text (the
 * "alfresco grand dinner" and the rest), with the cafés added below. The
 * photographs still come from `dining_experiences`, so changing a dinner's
 * picture in the admin changes it here.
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
  const [cafes, dinners] = await Promise.all([
    getCafes(),
    getDiningExperiences(),
  ]);
  /* Photographs only — the dinners' names and copy are not shown. */
  const photos = dinners.filter((d) => d.image).slice(0, 2);
  if (cafes.length === 0 && photos.length === 0) return null;

  return (
    <section className="relative bg-sand py-[var(--section-pad)]">
      <div className="u-container-wide">
        <SectionHeader
          eyebrow="At the table"
          title="Dinner is part of the trip"
          accent="Dinner"
          intro="Not a restaurant list. Four evenings we arrange ourselves, on nights you are already there — from a long table on a tea-estate lawn to the thali the region actually eats at home."
          align="split"
        />

        {photos.length > 0 ? (
          <div className="mt-14 grid gap-4 lg:mt-20 lg:grid-cols-6 lg:gap-5">
            {photos.map((dinner, index) => (
              <Rise
                key={dinner.slug}
                delay={index * 0.08}
                className={index === 0 ? "lg:col-span-4" : "lg:col-span-2"}
              >
                <span
                  className={`relative block w-full overflow-hidden rounded-[var(--radius-media)] ${
                    index === 0
                      ? "aspect-[16/10]"
                      : "aspect-[4/3] lg:aspect-auto lg:h-full"
                  }`}
                >
                  <Image
                    src={dinner.image!}
                    alt={dinner.alt}
                    fill
                    sizes={
                      index === 0
                        ? "(max-width: 1024px) 100vw, 56vw"
                        : "(max-width: 1024px) 100vw, 30vw"
                    }
                    className="object-cover"
                  />
                </span>
              </Rise>
            ))}
          </div>
        ) : null}

        {cafes.length > 0 ? (
          <div className="mt-20 flex flex-wrap items-end justify-between gap-4 border-t border-[var(--ink-hairline-strong)] pt-12 lg:mt-24">
            <h3 className="font-display text-36">Cafés we send people to</h3>
            <TextLink href="/homestays#cafes">All the cafés</TextLink>
          </div>
        ) : null}

        <Rise
          as="ul"
          stagger={0.09}
          className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4"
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
