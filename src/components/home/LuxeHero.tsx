import Image from "next/image";
import { HeroFilm, HeroFilmPlace } from "./HeroFilm";
import { Accent } from "@/components/primitives/Accent";
import { headlineChips } from "@/config/showcase";
import { LocalClock } from "./LocalClock";
import { Price } from "@/components/currency/Price";
import { cn } from "@/lib/cn";

/**
 * The first screen.
 *
 * Composition, and why it is this way round:
 *
 * (Superseded: the client asked for the footage full-bleed *behind* the type,
 * so the hero is now the film with a scrim and light type over it. The notes
 * below are kept for the history of the decision.)
 *
 * The headline used to sit on paper *above* the film rather than over it. Three
 * reasons, in order of how much they cost to get wrong. It is the LCP element
 * and text on a flat ground paints at first contentful paint, which no
 * overlaid treatment can match. It never has to be legible against footage,
 * so the film can be graded for the film rather than for a scrim. And an
 * enormous line of serif standing alone on paper is simply the more expensive
 * of the two looks — putting type over a photograph is what a template does
 * because it has nothing else.
 *
 * Two photographs are set *inside* the sentence as pill-shaped chips. That is
 * the one flourish in the hero, and it does real work: it puts the product —
 * mountains, a pass, a road — into the first line the eye lands on, without
 * asking the reader to look at a picture separately.
 *
 * The line reveal is CSS keyframes (`.u-hero-line`), not GSAP. A JS reveal
 * cannot start until hydration, which pushes the largest text paint past the
 * LCP budget on a throttled connection. Everything below the fold is GSAP;
 * this is the one place it must not be.
 */
export function LuxeHero({ fromPrice }: { fromPrice: number }) {
  return (
    <HeroFilm className="is-dark text-night-text">
      <section className="relative flex min-h-[100svh] flex-col pt-[calc(var(--header-h)+1.5rem)] pb-5 sm:pt-[calc(var(--header-h)+2.5rem)] sm:pb-7 lg:pt-[calc(var(--header-h)+4rem)] lg:pb-9">
        {/* Four faint verticals. They make the headline read as placed on a
            system rather than as centred in a box. */}
        <div aria-hidden="true" className="u-grid-lines opacity-60" />

        <div className="u-container-wide relative">
          {/* --- Masthead line ----------------------------------------- */}
          <div className="u-label flex items-baseline justify-between gap-4 border-b border-white/20 pb-4 text-night-text/80 sm:gap-6 sm:pb-5">
            <span className="whitespace-nowrap">
              Northeast India · Est. Guwahati
            </span>
            <span className="hidden whitespace-nowrap lg:block">
              Eight states · Permits handled
            </span>
            <span className="whitespace-nowrap max-sm:hidden">
              <LocalClock />
            </span>
          </div>
        </div>

        {/* On phones the statement sits low, just above the cards, so the
            footage gets the middle of the screen; from `sm` up it hangs
            under the masthead. */}
        <div className="u-container-wide relative max-sm:mt-auto">
          {/* --- The statement ------------------------------------------ */}
          <h1 className="u-statement mt-8 text-64 [text-shadow:0_2px_24px_rgb(0_0_0/0.25)] max-sm:text-[length:min(var(--step-64),11.1vw)] sm:mt-10 sm:text-88 lg:mt-14 lg:text-[length:min(var(--step-160),12svh)]">
            <span className="u-line-mask">
              <span className="u-hero-line" style={{ animationDelay: "40ms" }}>
                Eight states
                <HeroChip chip={headlineChips[0]} />
              </span>
            </span>
            <span className="u-line-mask">
              <span className="u-hero-line" style={{ animationDelay: "160ms" }}>
                most people never
              </span>
            </span>
            <span className="u-line-mask">
              <span className="u-hero-line" style={{ animationDelay: "280ms" }}>
                <HeroChip
                  chip={headlineChips[1]}
                  className="mr-[0.18em] ml-0"
                />
                <Accent>think</Accent> to visit.
              </span>
            </span>
          </h1>
        </div>

        {/* --- Cards resting on the film, at the foot of the screen ------- */}
        <div className="u-container-wide relative flex flex-wrap items-end justify-between gap-3 pt-8 sm:mt-auto sm:gap-4 sm:pt-10">
          <span className="u-glass u-label inline-flex items-center gap-3 rounded-full px-4 py-2.5 text-ink sm:px-5 sm:py-3">
            <span
              aria-hidden="true"
              className="size-1.5 rounded-full bg-ember"
            />
            <HeroFilmPlace />
          </span>

          {/* The qualifier drops below `sm`. At 390px the two columns fight
              for about 90px each and both wrap to three lines, which turns a
              price into a paragraph. */}
          <span className="u-glass flex items-center gap-5 rounded-[var(--radius-card)] px-4 py-3 text-ink sm:px-6 sm:py-4">
            <span>
              <span className="u-label block text-ink-faint">
                Seven nights, from
              </span>
              <span className="u-num mt-1 block font-display text-22 sm:text-28">
                <Price rupees={fromPrice} variant="stacked" />
              </span>
            </span>
            <span className="u-label hidden max-w-28 text-right leading-relaxed text-ink-faint sm:block">
              per person, all in
            </span>
          </span>
        </div>
      </section>
    </HeroFilm>
  );
}

/**
 * A photograph set into a line of type.
 *
 * Sized in `em` so it scales with the headline across every breakpoint — a
 * chip fixed in pixels is a chip that swallows a phone's line and disappears
 * on a desktop. `align-middle` on a pill this tall sits fractionally low
 * against a serif's x-height, hence the nudge.
 */
function HeroChip({
  chip,
  className,
}: {
  chip: (typeof headlineChips)[number];
  className?: string;
}) {
  return (
    <span
      className={cn(
        "relative ml-[0.18em] inline-block h-[0.62em] w-[1.32em] translate-y-[-0.04em]",
        "overflow-hidden rounded-full align-middle",
        className,
      )}
    >
      <Image
        src={chip.src}
        alt={chip.alt}
        fill
        sizes="160px"
        className="object-cover"
      />
    </span>
  );
}
