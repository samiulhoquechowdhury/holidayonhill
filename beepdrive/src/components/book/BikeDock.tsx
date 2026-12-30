"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { AvailabilityText } from "@/lib/availability";

/**
 * The bike page's dock: the price, whether it is free, and "Book".
 *
 * On a phone it is always there, at the bottom where the thumb is. On a wide
 * screen it floats in once the page has scrolled past the photograph.
 */
export function BikeDock({
  href,
  name,
  price,
  thumb,
  live,
  away,
  watch,
}: {
  href: string;
  name: string;
  price: string;
  thumb: string | null;
  live: AvailabilityText | null;
  /** Nothing free right now: the button says "Pick dates" instead. */
  away: boolean;
  /** On desktop the dock comes in once this has scrolled past. */
  watch: string;
}) {
  const reduce = useReducedMotion();
  const [wide, setWide] = useState(false);
  const [cardGone, setCardGone] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const on = () => setWide(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  /*
   * On a wide screen the booking card is sticky and never quite leaves, so
   * the dock comes in once the photograph has scrolled away instead — the
   * point at which somebody is reading the specification, not the price.
   */
  useEffect(() => {
    const el = document.getElementById(watch);
    /* Measured once: a sticky card's position moves with the scroll. */
    const past = el
      ? el.getBoundingClientRect().top + window.scrollY + 360
      : 560;
    const on = () => setCardGone(window.scrollY > past);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, [watch]);

  /* Room at the foot of the page, so the dock never covers the footer. */
  useEffect(() => {
    document.body.classList.add("has-dock");
    return () => document.body.classList.remove("has-dock");
  }, []);

  const show = !wide || cardGone;

  return (
    <AnimatePresence>
      {show ? (
        <motion.div
          key="dock"
          initial={reduce ? { opacity: 0 } : { y: 110, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={reduce ? { opacity: 0 } : { y: 110, opacity: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 32 }}
          className="fixed inset-x-0 bottom-0 z-40 lg:bottom-6 lg:flex lg:justify-center lg:px-6"
        >
          <div className="border-line-strong flex w-full items-center gap-3 border-t bg-paper/90 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-2xl backdrop-saturate-150 lg:w-[min(44rem,100%)] lg:rounded-full lg:border lg:py-2.5 lg:pr-2.5 lg:pl-2.5 lg:shadow-[0_24px_60px_-24px_rgb(16_24_20/0.3)]">
            {thumb ? (
              /* eslint-disable-next-line @next/next/no-img-element -- local WebP or API path */
              <img
                src={thumb}
                alt=""
                className="hidden size-12 shrink-0 rounded-full object-cover sm:block"
              />
            ) : null}
            <div className="min-w-0 flex-1">
              <p className="text-13 hidden truncate text-ink-soft lg:block">
                {name}
              </p>
              <p className="flex items-baseline gap-1.5">
                <span className="tnum text-[1.35rem] leading-tight font-semibold">
                  {price}
                </span>
                <span className="text-12 text-ink-soft">/ day</span>
              </p>
              {live ? (
                <p className="flex items-center gap-1.5 truncate text-12 text-ink-soft">
                  <span
                    aria-hidden="true"
                    className={`size-1.5 shrink-0 rounded-full ${
                      live.tone === "away"
                        ? "bg-[oklch(0.78_0.12_30)]"
                        : live.tone === "few"
                          ? "bg-[oklch(0.84_0.15_80)]"
                          : "bg-[var(--color-beep)]"
                    }`}
                  />
                  <span className="truncate">{live.label}</span>
                </p>
              ) : null}
            </div>
            <Link
              href={href}
              className="press text-15 flex h-12 shrink-0 items-center gap-2 rounded-full bg-[var(--color-beep)] px-6 font-semibold text-night shadow-[0_0_34px_-8px_var(--color-beep)]"
            >
              {away ? "Pick dates" : "Book now"}
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="size-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </Link>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
