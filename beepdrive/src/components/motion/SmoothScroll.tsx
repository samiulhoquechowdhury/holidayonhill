"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";

/**
 * Inertial scrolling for the whole site.
 *
 * Lenis drives the *native* scroll position rather than faking one with a
 * transformed wrapper, so `position: sticky`, anchor links, find-in-page and
 * `useScroll` all keep working — which is the reason it is this library and
 * not one that hijacks the document.
 *
 * Off under reduced motion, and off on touch screens, where the platform's
 * own momentum is better than anything a script can imitate.
 */
export function SmoothScroll() {
  /*
   * Off in the booking flow. It is a form: the browser scrolls a focused
   * field into view itself, and inertia fighting that is a field the keyboard
   * covers.
   */
  const inFlow = /^\/book(ed)?\//.test(usePathname());

  useEffect(() => {
    if (inFlow) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduce.matches) return;

    const lenis = new Lenis({
      lerp: 0.085,
      wheelMultiplier: 0.95,
      anchors: { offset: -96 },
    });

    let frame = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      frame = requestAnimationFrame(raf);
    };
    frame = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(frame);
      lenis.destroy();
    };
  }, [inFlow]);

  return null;
}
