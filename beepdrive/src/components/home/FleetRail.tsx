"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import { categoryLabel, rupees, type Bike } from "@/lib/fleet";
import { bikePhoto } from "@/lib/photo";
import { ArrowDisc } from "./Parts";
import type { AvailabilityText } from "@/lib/availability";
import { AvailabilityBadge } from "@/components/AvailabilityBadge";

/** Live availability per slug, worked out on the server. */
type Live = Record<string, AvailabilityText | null>;

/**
 * The fleet, as a gallery you scroll *through*.
 *
 * On a wide screen the section pins to the viewport and vertical scrolling
 * slides the row of bikes sideways — the page keeps moving under the wheel,
 * it just moves along instead of down. Each photograph also drifts the other
 * way inside its own card, so the cards read as windows onto something
 * behind them rather than as flat tiles.
 *
 * ## The fallbacks
 *
 * The server renders the plain version: a native horizontal scroller with
 * snap points, which is also what a phone gets (a pinned section on a phone
 * fights the address bar and the swipe-back gesture) and what reduced motion
 * gets. The pinned version is switched on after mount, below the fold, so the
 * swap is never seen.
 */
export function FleetRail({
  bikes,
  live = {},
}: {
  bikes: Bike[];
  live?: Live;
}) {
  const reduce = useReducedMotion();
  const [wide, setWide] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const on = () => setWide(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  const pinned = wide && !reduce;
  return pinned ? (
    <Pinned bikes={bikes} live={live} />
  ) : (
    <Swipe bikes={bikes} live={live} />
  );
}

function Pinned({ bikes, live }: { bikes: Bike[]; live: Live }) {
  const outer = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [travel, setTravel] = useState(0);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const measure = () =>
      setTravel(Math.max(0, el.scrollWidth - window.innerWidth));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  const { scrollYProgress } = useScroll({
    target: outer,
    offset: ["start start", "end end"],
  });
  const p = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 28,
    mass: 0.4,
  });
  const x = useTransform(p, [0, 1], [0, -travel]);
  const bar = useTransform(p, [0, 1], ["0%", "100%"]);

  return (
    <section
      ref={outer}
      id="fleet"
      aria-label="The fleet"
      className="relative"
      /* One screen to sit in, plus one pixel of scroll per pixel of travel. */
      style={{ height: `calc(100svh + ${travel}px)` }}
    >
      <div className="sticky top-0 flex h-[100svh] flex-col justify-center overflow-hidden">
        <RailHead count={bikes.length} bar={bar} />
        <motion.div
          ref={track}
          className="mt-10 flex w-max gap-5 pr-[8vw] pl-14 will-change-transform"
          style={{ x }}
        >
          {bikes.map((bike, i) => (
            <Tile
              key={bike.id}
              bike={bike}
              index={i}
              progress={p}
              live={live[bike.slug] ?? null}
            />
          ))}
          <EndTile count={bikes.length} />
        </motion.div>
      </div>
    </section>
  );
}

function Swipe({ bikes, live }: { bikes: Bike[]; live: Live }) {
  return (
    <section id="fleet" aria-label="The fleet" className="py-24">
      <RailHead count={bikes.length} />
      <div className="mt-10 flex snap-x snap-mandatory [scrollbar-width:none] gap-4 overflow-x-auto scroll-smooth px-5 pb-6 sm:px-10 [&::-webkit-scrollbar]:hidden">
        {bikes.map((bike, i) => (
          <div key={bike.id} className="snap-start">
            <Tile bike={bike} index={i} live={live[bike.slug] ?? null} />
          </div>
        ))}
        <div className="snap-start">
          <EndTile count={bikes.length} />
        </div>
      </div>
    </section>
  );
}

function RailHead({
  count,
  bar,
}: {
  count: number;
  bar?: MotionValue<string>;
}) {
  return (
    <div className="mx-auto flex w-full max-w-[90rem] flex-wrap items-end justify-between gap-6 px-5 sm:px-10 lg:px-14">
      <div>
        <p className="eyebrow text-ink-soft">
          <span
            aria-hidden="true"
            className="size-1.5 rounded-full bg-[var(--color-beep)] shadow-[0_0_10px_var(--color-beep)]"
          />
          The fleet · {count} models
        </p>
        <h2 className="display mt-4 text-[clamp(2.75rem,7vw,6.5rem)]">
          Scooters to{" "}
          <span className="accent text-[var(--color-beep-ink)]">Enfields</span>
        </h2>
      </div>
      <div className="flex items-center gap-5">
        {bar ? (
          <span
            aria-hidden="true"
            className="bg-line-strong relative hidden h-px w-40 overflow-hidden lg:block"
          >
            <motion.span
              className="absolute inset-y-0 left-0 bg-[var(--color-beep)]"
              style={{ width: bar }}
            />
          </span>
        ) : null}
        <Link
          href="/fleet"
          className="press group border-line-strong text-15 inline-flex h-12 items-center gap-3 rounded-full border pr-1.5 pl-5 font-medium hover:border-[var(--color-beep)]"
        >
          View all
          <ArrowDisc className="size-9" />
        </Link>
      </div>
    </div>
  );
}

function Tile({
  bike,
  index,
  progress,
  live,
}: {
  bike: Bike;
  index: number;
  progress?: MotionValue<number>;
  live: AvailabilityText | null;
}) {
  const photo = bikePhoto(bike);
  const n = String(index + 1).padStart(2, "0");

  return (
    <Link
      href={`/fleet/${bike.slug}`}
      className="on-dark group ring-line relative block h-[30rem] w-[19rem] shrink-0 overflow-hidden rounded-[1.75rem] bg-paper ring-1 sm:w-[22rem] lg:h-[34rem] lg:w-[25rem]"
    >
      {photo ? (
        <TilePhoto
          src={photo.small}
          alt={photo.alt}
          focus={photo.focus}
          progress={progress}
        />
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(30rem 20rem at 80% 0%, color-mix(in oklab, var(--color-beep) 22%, transparent), transparent 60%)",
          }}
        />
      )}

      <div
        aria-hidden="true"
        className="absolute inset-0 bg-linear-to-t from-night via-night/40 to-night/10"
      />

      <div className="absolute inset-x-0 top-0 flex items-start justify-between p-5">
        <span className="glass text-bone rounded-full px-3 py-1.5 text-12 font-medium">
          {categoryLabel(bike.category)}
        </span>
        <span className="tnum text-15 text-bone/50 font-[family-name:var(--font-display)] font-semibold">
          {n}
        </span>
      </div>

      <div className="absolute inset-x-0 bottom-0 p-6">
        {live ? (
          <div className="mb-3">
            <AvailabilityBadge text={live} size="sm" onPhoto />
          </div>
        ) : null}
        <p className="tnum text-13 text-bone/60">
          {bike.engineCc === null ? "Electric" : `${bike.engineCc}cc`} ·{" "}
          {bike.transmission === "automatic" ? "Automatic" : "Geared"}
          {bike.kmPerDayIncluded === null
            ? " · Unlimited km"
            : ` · ${bike.kmPerDayIncluded} km/day`}
        </p>
        <h3 className="display text-bone mt-2 text-[2.1rem] leading-[0.95]">
          {bike.name}
        </h3>
        <div className="mt-5 flex items-center justify-between gap-3">
          <p className="text-bone">
            <span className="tnum text-28 font-semibold">
              {rupees(bike.pricePerDay)}
            </span>
            <span className="text-bone/60 text-14"> / day</span>
          </p>
          <ArrowDisc className="size-12" />
        </div>
      </div>
    </Link>
  );
}

/** The photo inside a tile, drifting against the rail when pinned. */
function TilePhoto({
  src,
  alt,
  focus,
  progress,
}: {
  src: string;
  alt: string;
  focus: string;
  progress?: MotionValue<number>;
}) {
  const fallback = useSpring(0);
  const x = useTransform(progress ?? fallback, [0, 1], ["6%", "-6%"]);
  return (
    <motion.div
      className="absolute inset-y-0 -left-[8%] w-[116%]"
      style={progress ? { x } : undefined}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- local WebP or API path */}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        className="size-full object-cover transition-transform duration-[1200ms] ease-[var(--ease-out)] group-hover:scale-[1.06]"
        style={{ objectPosition: focus }}
      />
    </motion.div>
  );
}

function EndTile({ count }: { count: number }) {
  return (
    <Link
      href="/fleet"
      className="group relative flex h-[30rem] w-[19rem] shrink-0 flex-col justify-between overflow-hidden rounded-[1.75rem] bg-[var(--color-beep)] p-7 text-night sm:w-[22rem] lg:h-[34rem] lg:w-[25rem]"
    >
      <ArrowDisc tone="night" className="size-14" />
      <div>
        <p className="display text-[3rem] leading-[0.95]">
          All {count} bikes, dates and prices
        </p>
        <p className="text-15 mt-4 text-night/70">
          Search your dates and see what is free and what it costs.
        </p>
      </div>
    </Link>
  );
}
