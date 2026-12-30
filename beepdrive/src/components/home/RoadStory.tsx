"use client";

import { useRef } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { SCENES, src } from "@/config/stock";

/**
 * A framed photograph that opens out to the full width of the screen as it
 * scrolls up, while the picture inside it settles from a zoom — the frame
 * grows, the subject shrinks, and the eye reads the gap as depth.
 *
 * Clip-path and transform only; both are composited. The statement over it
 * is real text in the DOM, readable with or without any of this running.
 */
export function RoadStory() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const p = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 28,
    mass: 0.4,
  });

  const inset = useTransform(p, [0, 0.45], [12, 0]);
  const radius = useTransform(p, [0, 0.45], [36, 0]);
  const clip = useTransform(
    [inset, radius],
    ([i, r]) => `inset(${i}% ${i}% ${i}% ${i}% round ${r}px)`,
  );
  const zoom = useTransform(p, [0, 1], [1.35, 1]);
  const y = useTransform(p, [0, 1], ["-12%", "12%"]);
  const textY = useTransform(p, [0.1, 0.9], ["40%", "-40%"]);

  return (
    <section ref={ref} className="on-dark relative h-[130svh] lg:h-[150svh]">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <motion.div
          className="absolute inset-0"
          style={reduce ? undefined : { clipPath: clip }}
        >
          <motion.div
            className="absolute -inset-[6%] will-change-transform"
            style={reduce ? undefined : { scale: zoom, y }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- local WebP */}
            <img
              src={src(SCENES.teaRoad)}
              alt={SCENES.teaRoad.alt}
              loading="lazy"
              className="size-full object-cover"
              style={{ objectPosition: SCENES.teaRoad.focus }}
            />
          </motion.div>
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-linear-to-b from-night/70 via-night/25 to-night/80"
          />
        </motion.div>

        <motion.div
          className="text-bone relative mx-auto flex h-full max-w-[90rem] flex-col justify-center px-5 sm:px-10 lg:px-14"
          style={reduce ? undefined : { y: textY }}
        >
          <p className="eyebrow text-bone/70">
            <span
              aria-hidden="true"
              className="size-1.5 rounded-full bg-[var(--color-beep)] shadow-[0_0_10px_var(--color-beep)]"
            />
            Out of Guwahati
          </p>
          <p className="display mt-6 max-w-5xl text-[clamp(2.75rem,8vw,7.5rem)]">
            Tea gardens by lunch.{" "}
            <span className="accent text-[var(--color-beep-ink)]">
              Shillong
            </span>{" "}
            by dark.
          </p>
          <p className="text-bone/80 mt-6 max-w-lg text-18">
            The roads out of the city climb fast. Every bike here is chosen for
            them — and comes with the helmets, the paperwork and a number to
            call.
          </p>
        </motion.div>
      </div>
    </section>
  );
}
