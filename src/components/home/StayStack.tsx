import Image from "next/image";
import Link from "next/link";
import { SplitReveal } from "@/components/motion/SplitReveal";
import { Rise } from "@/components/motion/Rise";
import { Accent } from "@/components/primitives/Accent";
import {
  ArrowButton,
  LuxeButtonLink,
} from "@/components/primitives/LuxeButton";
import { getGuwahatiHomestays } from "@/lib/content-db";
import { getDestinationName } from "@/content/destinations";
import { stayShots } from "@/config/showcase";
import { Price } from "@/components/currency/Price";

/**
 * Homestays.
 *
 * The photographs are stacked and rotated rather than gridded — three prints
 * dropped on a table. It is the one hand-made gesture on an otherwise very
 * ruled page, and it is here specifically because this is the section about
 * staying in somebody's house: a perfectly aligned grid of three would say
 * "inventory", and inventory is the wrong word for a family's spare room.
 *
 * Rotation is applied at fixed angles rather than randomly. A random tilt
 * changes on every render and, worse, will eventually produce three angles
 * that all lean the same way and read as a mistake.
 *
 * The quote underneath is a real trust device rather than decoration: it
 * names the host and the village, because an unattributed testimonial is
 * worth strictly nothing.
 */
export async function StayStack() {
  /*
   * The houses somebody can actually book, which today means Guwahati.
   *
   * This read `await getFeaturedHomestays(3)`, and `featured` is scattered across
   * the original twelve-house content set — so the home page was showing one
   * real Guwahati house beside two placeholder entries in Majuli and
   * Mawphlang that the homestays page itself lists as "coming soon". The
   * front page was advertising houses the rest of the site says are not
   * open yet.
   */
  const stays = await getGuwahatiHomestays();

  return (
    <section className="relative bg-paper py-[var(--section-pad)]">
      <div className="u-container-wide">
        <div className="grid gap-16 lg:grid-cols-[1fr_1.05fr] lg:items-center lg:gap-24">
          {/* --- The stack ------------------------------------------------ */}
          {/* The prints are rotated and translated up to 12% out of this box,
              so the box itself is inset on a phone. Without the inset the
              stack overhangs the gutter and gives the whole document real
              horizontal scroll — `overflow-x: clip` on <html> now catches
              that too, but a layer that relies on being clipped is a layer
              that is one refactor away from escaping again. */}
          <div className="relative mx-auto aspect-[4/5] w-[86%] max-w-md sm:w-full lg:max-w-none">
            {STACK.map((card, index) => (
              <Rise
                key={card.rotate}
                delay={index * 0.1}
                distance={40}
                className="absolute inset-0"
                start="top 88%"
              >
                {/* The transform is inline rather than a utility, because an
                    inline transform beats Tailwind's — a `hover:rotate-0`
                    class here would silently be dead code. The stack is
                    deliberately static; the motion is the entrance. */}
                <span
                  className="block h-full w-full overflow-hidden rounded-[var(--radius-media)] shadow-[var(--shadow-lift)]"
                  style={{
                    transform: `rotate(${card.rotate}deg) scale(${card.scale}) translate(${card.x}%, ${card.y}%)`,
                  }}
                >
                  <span className="relative block h-full w-full">
                    <Image
                      src={stayShots[index] ?? ""}
                      alt={card.alt}
                      fill
                      sizes="(max-width: 1024px) 90vw, 40vw"
                      className="object-cover"
                    />
                  </span>
                </span>
              </Rise>
            ))}

            {/*
              A rating chip used to rest on the corner of the top print:
              "4.9 / 5 · Across 214 stays", beside a stock portrait.

              Every part of it was invented. There is no review system behind
              this site, no 214 stays were counted, and the face belonged to
              nobody who had stayed anywhere. It is removed rather than
              rewritten, because the honest version of a rating nobody has
              collected is no rating.

              It comes back when there are real reviews. `homestays.rating`
              and `homestays.review_count` are already in the schema, both
              nullable on purpose, with a CHECK that keeps a rating between 0
              and 5 — so the data has somewhere to live the day it exists.
            */}
          </div>

          {/* --- The argument --------------------------------------------- */}
          <div>
            <Rise className="u-label mb-6 flex items-center gap-4 text-ink-faint">
              <span className="h-px w-12 bg-[var(--ink-hairline-strong)]" />
              Homestays
            </Rise>

            <SplitReveal className="text-48 lg:text-88">
              Stay in somebody&rsquo;s <Accent>house</Accent>
            </SplitReveal>

            <Rise delay={0.1}>
              <p className="u-lede mt-8 max-w-xl text-18 text-ink-soft">
                Every homestay here is owned and run by the family living in it,
                and they set their own rates. We take a booking commission and
                nothing else. Some of them have no road to them at all.
              </p>

              {/*
                A testimonial stood here, attributed to "Anjali M. · guest of
                the Lotha family, Kohima". Both the quote and the guest were
                invented, and the family named is a real community in a real
                place — which makes it not a placeholder but a fabricated
                statement about identifiable people.

                What replaces it is the same visual weight saying something
                the business can stand behind: how the houses work, in its own
                voice, attributed to nobody. It is not a testimonial and does
                not pretend to be one. A real guest quote goes here when there
                is a real guest to quote.
              */}
              <blockquote className="mt-10 border-l-2 border-clay pl-6">
                <p className="font-display text-22 lg:text-28">
                  You are a guest in a working house, not a customer in a small
                  hotel. Meals are what the family is eating.
                </p>
              </blockquote>

              <div className="mt-10">
                <LuxeButtonLink href="/homestays" variant="ghost">
                  Browse homestays
                </LuxeButtonLink>
              </div>
            </Rise>
          </div>
        </div>

        {/* --- The real ones --------------------------------------------- */}
        <Rise
          as="ul"
          stagger={0.09}
          className="mt-24 grid grid-cols-2 gap-x-4 gap-y-10 border-t border-[var(--ink-hairline)] pt-14 sm:gap-x-6 lg:mt-32 lg:grid-cols-4"
        >
          {stays.map((stay, index) => (
            <li key={stay.slug}>
              <Link
                href={`/homestays/${stay.slug}`}
                className="group block h-full"
              >
                <span className="relative block aspect-[3/2] overflow-hidden rounded-[var(--radius-card)]">
                  <Image
                    /*
                      The house's own photograph. This was
                      `stayShots[(index + 1) % …]` — a generic stock
                      rotation — so the card showed a timber room that had
                      nothing to do with the house named underneath it, and
                      went on doing so after the client's real photography
                      arrived. `stayShots` stays as the fallback for an
                      entry that has no picture yet.
                    */
                    src={
                      stay.image ??
                      stayShots[(index + 1) % stayShots.length] ??
                      ""
                    }
                    alt={stay.heroAlt}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 30vw"
                    className="u-media-push object-cover"
                  />
                  <span className="u-glass u-label absolute top-4 right-4 rounded-full px-3.5 py-1.5">
                    {getDestinationName(stay.state)}
                  </span>
                </span>

                <span className="mt-5 flex items-start justify-between gap-5">
                  <span className="min-w-0">
                    <span className="block text-22">{stay.name}</span>
                    <span className="mt-1.5 block text-14 text-ink-soft">
                      {stay.locality}
                      {stay.hostName ? ` · hosted by ${stay.hostName}` : ""}
                    </span>
                    <span className="u-num u-label mt-4 block text-clay-ink">
                      {stay.fromPrice !== undefined ? (
                        <>
                          <Price rupees={stay.fromPrice} /> a night
                        </>
                      ) : (
                        "Rate on request"
                      )}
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

/**
 * Fixed angles, fixed offsets. Three prints, two leaning one way and one the
 * other, with the front one squarest — the arrangement a person makes when
 * they put photographs down, which is the point.
 */
const STACK = [
  {
    rotate: -7,
    scale: 0.86,
    x: -12,
    y: -8,
    alt: "A timber homestay standing alone in pine forest",
  },
  {
    rotate: 5,
    scale: 0.9,
    x: 12,
    y: 6,
    alt: "A stilted guest house above still water at dusk",
  },
  {
    rotate: -1.5,
    scale: 1,
    x: 0,
    y: 0,
    alt: "A warm timber bedroom with lamps lit and shutters open",
  },
] as const;
