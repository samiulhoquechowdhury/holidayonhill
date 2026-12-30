"use client";

import Link from "next/link";
import { useRef, type PointerEvent } from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { site } from "@/config/site";
import { SCENES, src as stockSrc } from "@/config/stock";
import { ArrowDisc } from "@/components/home/Parts";

export type HeroChip = { k: string; v: string };

/**
 * The first screen: one photograph, four planes of depth.
 *
 * As the hero scrolls away each plane moves at its own rate — the
 * photograph sinks and slowly zooms, the outlined wordmark behind the type
 * rises faster than the page, the headline lifts and fades, and the glass
 * chips run ahead of everything. On a pointer device the same planes also
 * shift a few pixels against the cursor, in proportion to how "near" each
 * one is. Nothing here is decorative motion for its own sake: the
 * difference in speeds is what makes a flat photograph read as a scene.
 *
 * ## What still holds without script
 *
 * The headline's entrance is CSS (`line-up`), so it paints at first paint and
 * cannot be left hidden. The parallax is transform-only on top of a layout
 * that is complete without it. Under reduced motion every plane stays put.
 *
 * ## The photograph
 *
 * A featured bike's own shot from the admin when there is one; until then a
 * stock night-riding scene from `config/stock.ts`.
 */
export function Hero({
  chips,
  image,
  imageAlt,
}: {
  chips: HeroChip[];
  image: string | null;
  imageAlt: string;
}) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });
  const p = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 30,
    mass: 0.35,
  });

  const photoY = useTransform(p, [0, 1], ["0%", "28%"]);
  const photoScale = useTransform(p, [0, 1], [1.08, 1.28]);
  const wordY = useTransform(p, [0, 1], ["0%", "-70%"]);
  const textY = useTransform(p, [0, 1], ["0%", "-35%"]);
  const textOpacity = useTransform(p, [0, 0.7], [1, 0]);
  const chipsY = useTransform(p, [0, 1], ["0%", "-120%"]);
  const dim = useTransform(p, [0, 1], [0, 0.65]);

  /* Pointer depth: −0.5…0.5 across the hero, sprung so it glides. */
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 60, damping: 18 });
  const sy = useSpring(my, { stiffness: 60, damping: 18 });
  const photoX = useTransform(sx, (v) => v * -26);
  const photoYp = useTransform(sy, (v) => v * -18);
  const wordX = useTransform(sx, (v) => v * 40);
  const textX = useTransform(sx, (v) => v * 12);
  const chipsX = useTransform(sx, (v) => v * 22);

  const onMove = (e: PointerEvent) => {
    if (reduce || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  };

  const photo = image ?? stockSrc(SCENES.night);
  const alt = image ? imageAlt : SCENES.night.alt;
  const still = reduce ?? false;

  return (
    <section
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={() => {
        mx.set(0);
        my.set(0);
      }}
      className="on-dark text-bone relative isolate -mt-20 flex h-[100svh] min-h-[40rem] flex-col overflow-hidden bg-night"
    >
      {/* --- Plane 0: the photograph -------------------------------------- */}
      <motion.div
        className="absolute inset-0 -z-20 will-change-transform"
        style={still ? undefined : { y: photoY, scale: photoScale }}
      >
        <motion.div
          className="absolute -inset-8"
          style={still ? undefined : { x: photoX, y: photoYp }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- a local
              file or an API path; already WebP at a known width. */}
          <img
            src={photo}
            alt={alt}
            fetchPriority="high"
            className="size-full object-cover"
            style={{ objectPosition: SCENES.night.focus }}
          />
        </motion.div>
      </motion.div>

      {/* Grade: dark at the foot for the type, a lime breath top-right. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10"
        style={{
          background: [
            "linear-gradient(to top, var(--color-night) 0%, oklch(0.135 0.005 150 / 0.75) 30%, oklch(0.135 0.005 150 / 0.15) 65%, oklch(0.135 0.005 150 / 0.55) 100%)",
            "radial-gradient(60rem 30rem at 90% 0%, color-mix(in oklab, var(--color-beep) 14%, transparent), transparent 60%)",
          ].join(", "),
        }}
      />
      <motion.div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-night"
        style={{ opacity: still ? 0 : dim }}
      />

      {/* --- Plane 1: the wordmark, outlined, behind the type -------------- */}
      <motion.p
        aria-hidden="true"
        className="display outline-text pointer-events-none absolute inset-x-0 top-[22%] -z-10 text-center text-[clamp(6rem,24vw,26rem)] leading-none whitespace-nowrap select-none"
        style={still ? undefined : { y: wordY, x: wordX }}
      >
        BeepDrive
      </motion.p>

      {/* --- Plane 2: the headline ---------------------------------------- */}
      <motion.div
        className="mx-auto mt-auto w-full max-w-[90rem] px-5 pb-24 sm:px-10 sm:pb-40 lg:px-14"
        style={still ? undefined : { y: textY, x: textX, opacity: textOpacity }}
      >
        <p className="rise eyebrow text-bone/75">
          <span
            aria-hidden="true"
            className="size-1.5 rounded-full bg-[var(--color-beep)] shadow-[0_0_12px_var(--color-beep)]"
          />
          <span className="max-sm:hidden">Self-drive bike rental · </span>
          {site.city}, {site.state}
        </p>

        <h1 className="display mt-6 text-[clamp(4.1rem,17vw,11.5rem)] sm:text-[clamp(4.1rem,12vw,11.5rem)]">
          <span className="line-mask">
            <span className="line-up" style={{ animationDelay: "60ms" }}>
              Ride the
            </span>
          </span>
          <span className="line-mask">
            <span className="line-up" style={{ animationDelay: "160ms" }}>
              <span className="accent pr-[0.06em] text-[var(--color-beep-ink)]">
                Northeast
              </span>
              .
            </span>
          </span>
        </h1>

        <div className="mt-8 flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <p
            className="rise text-bone/80 max-w-[30rem] text-18 leading-snug sm:text-[1.3rem]"
            style={{ animationDelay: "320ms" }}
          >
            Scooters, commuters and Royal Enfields — delivered to your door,
            your hotel or Guwahati airport.
          </p>

          <div
            className="rise flex flex-wrap gap-3"
            style={{ animationDelay: "420ms" }}
          >
            <Link
              href="/fleet"
              className="press group inline-flex h-16 items-center gap-4 rounded-full bg-[var(--color-beep)] pr-2 pl-7 text-18 font-semibold text-night hover:bg-ink hover:text-paper"
            >
              Book your ride
              <ArrowDisc tone="night" className="size-12" />
            </Link>
            <Link
              href="#fleet"
              className="press glass text-bone hover:bg-bone/15 inline-flex h-16 items-center rounded-full px-7 text-18 font-medium"
            >
              Explore the fleet
            </Link>
          </div>
        </div>
      </motion.div>

      {/* --- Plane 3: the chips, nearest of all --------------------------- */}
      {chips.length > 0 ? (
        <motion.dl
          className="absolute top-28 right-5 hidden flex-col gap-2 sm:right-10 md:flex lg:right-14"
          style={still ? undefined : { y: chipsY, x: chipsX }}
        >
          {chips.map((chip, i) => (
            <div
              key={chip.v}
              className="rise glass min-w-36 rounded-[1.1rem] px-5 py-3.5"
              style={{ animationDelay: `${500 + i * 90}ms` }}
            >
              <dt className="tnum text-22 font-semibold">{chip.k}</dt>
              <dd className="text-bone/65 text-12 tracking-[0.06em] uppercase">
                {chip.v}
              </dd>
            </div>
          ))}
        </motion.dl>
      ) : null}

      {/* Scroll cue. */}
      <div
        aria-hidden="true"
        className="text-bone/50 absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-12 tracking-[0.2em] uppercase lg:flex"
      >
        Scroll
        <span className="bg-bone/15 relative h-10 w-px overflow-hidden">
          <span className="absolute inset-x-0 top-0 h-1/2 animate-[cue_1.8s_var(--ease-out)_infinite] bg-[var(--color-beep)]" />
        </span>
      </div>
    </section>
  );
}
