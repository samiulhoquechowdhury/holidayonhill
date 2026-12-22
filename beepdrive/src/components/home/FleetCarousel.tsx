"use client";

import Link from "next/link";
import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { categoryLabel, rupees, type Bike } from "@/lib/fleet";

/**
 * The fleet as a fan of cards: one in front, two either side, tilted away.
 *
 * ## How it works without JavaScript
 *
 * Every card's position is a CSS transform computed from its distance to
 * the active index, and the server renders it with the middle bike active.
 * So the fan is already drawn in the HTML; script only makes the arrows
 * move it. Without script the buttons do nothing but the front card links
 * to its bike and "View all" links to the fleet, so nothing is unreachable.
 *
 * ## Why it never moves on its own
 *
 * An auto-advancing carousel needs a pause control, stops being readable
 * the moment somebody starts reading it, and moves the card they were
 * about to tap. This one moves when asked: arrows, the keyboard, a swipe,
 * or a tap on a side card.
 *
 * ## Why transforms only
 *
 * `translate`, `rotateY` and `scale` are composited; nothing here changes
 * layout, so moving the fan never reflows the page under it. Reduced motion
 * collapses the transition through the global rule — the cards still move,
 * instantly.
 */
export function FleetCarousel({ bikes }: { bikes: Bike[] }) {
  const [active, setActive] = useState(Math.floor((bikes.length - 1) / 2));
  const startX = useRef<number | null>(null);

  const go = (to: number) =>
    setActive(Math.max(0, Math.min(bikes.length - 1, to)));

  const onKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      go(active - 1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      go(active + 1);
    }
  };

  /* A swipe: past 40px of travel is a decision, under it is a tap. */
  const onDown = (e: PointerEvent) => {
    startX.current = e.clientX;
  };
  const onUp = (e: PointerEvent) => {
    if (startX.current === null) return;
    const dx = e.clientX - startX.current;
    startX.current = null;
    if (Math.abs(dx) > 40) go(active + (dx < 0 ? 1 : -1));
  };

  const current = bikes[active];

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="The fleet"
      tabIndex={0}
      onKeyDown={onKey}
      className="outline-none"
    >
      <div
        onPointerDown={onDown}
        onPointerUp={onUp}
        className="relative h-[27rem] touch-pan-y [--step:clamp(5.5rem,15vw,14.75rem)] sm:h-[31rem]"
      >
        {bikes.map((bike, i) => {
          const o = i - active;
          const d = Math.abs(o);
          const hidden = d > 2;
          const scale = d === 0 ? 1 : d === 1 ? 0.8 : 0.68;
          return (
            <div
              key={bike.id}
              aria-hidden={d !== 0}
              className="absolute top-1/2 left-1/2 h-[23rem] w-[15.5rem] transition-[transform,opacity] duration-[var(--t-slow)] ease-[var(--ease-out)] sm:h-[26.5rem] sm:w-[19rem]"
              style={{
                transform: `translate(-50%, -50%) translateX(calc(var(--step) * ${o})) perspective(1400px) rotateY(${o * -16}deg) scale(${scale})`,
                zIndex: 10 - d,
                opacity: hidden ? 0 : 1,
                pointerEvents: hidden ? "none" : undefined,
              }}
            >
              <Card bike={bike} front={d === 0} />
              {/* A side card is a control that brings it to the front. */}
              {d !== 0 && !hidden ? (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => go(i)}
                  className="absolute inset-0 cursor-pointer rounded-[1.75rem]"
                >
                  <span className="sr-only">Show the {bike.name}</span>
                </button>
              ) : null}
            </div>
          );
        })}
      </div>

      {/* Polite, so a screen reader hears where it moved to without the
          arrow press being interrupted. */}
      <p className="sr-only" aria-live="polite">
        {current ? `${active + 1} of ${bikes.length}: ${current.name}` : ""}
      </p>

      <div className="mt-6 flex items-center justify-center gap-5">
        <RoundButton
          label="Previous bike"
          disabled={active === 0}
          onClick={() => go(active - 1)}
          flip
        />
        <Link
          href="/fleet"
          className="text-15 font-medium underline-offset-4 hover:underline"
        >
          View all {bikes.length} bikes
        </Link>
        <RoundButton
          label="Next bike"
          disabled={active === bikes.length - 1}
          onClick={() => go(active + 1)}
        />
      </div>
    </div>
  );
}

function Card({ bike, front }: { bike: Bike; front: boolean }) {
  /* A Set, because an electric's kind and its engine are both "Electric". */
  const chips = [
    ...new Set([
      categoryLabel(bike.category).replace(/s$/, ""),
      bike.engineCc === null ? "Electric" : `${bike.engineCc}cc`,
      bike.transmission === "automatic" ? "Automatic" : "Geared",
      bike.seats === 1 ? "Solo" : "2 seats",
    ]),
  ];

  return (
    <div
      className={`relative size-full overflow-hidden rounded-[1.75rem] bg-ink transition-shadow duration-[var(--t-slow)] ${front ? "shadow-[0_30px_60px_-24px_rgb(16_20_26/0.55)] ring-4 ring-paper" : ""}`}
    >
      {bike.image ? (
        /* eslint-disable-next-line @next/next/no-img-element -- API volume */
        <img
          src={bike.image}
          alt={front ? bike.heroAlt : ""}
          loading="lazy"
          className="absolute inset-0 size-full object-cover"
        />
      ) : (
        /*
         * No photograph yet: the bike's kind, set large, on the brand dark.
         * A stock photo here would be a different bike with this one's
         * price on it.
         */
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(28rem 20rem at 80% 0%, color-mix(in oklab, var(--color-beep) 26%, transparent), transparent 60%)",
          }}
        >
          <p className="display absolute top-6 left-6 text-[3.25rem] text-paper/12">
            {bike.engineCc === null ? "EV" : `${bike.engineCc}`}
            <span className="text-[1.5rem]">
              {bike.engineCc === null ? "" : "cc"}
            </span>
          </p>
          <p className="absolute top-[7.5rem] left-6 text-12 tracking-[0.16em] text-paper/45 uppercase">
            Photograph coming
          </p>
        </div>
      )}

      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-2/3 bg-linear-to-t from-ink via-ink/70 to-transparent"
      />

      <div className="absolute inset-x-0 bottom-0 p-5">
        <p className="inline-flex rounded-full bg-paper px-2.5 py-1 text-12 font-semibold text-ink">
          <span className="tnum">{rupees(bike.pricePerDay)}</span>
          <span className="font-normal text-ink-soft">/day</span>
        </p>
        <h3 className="display mt-2 text-[1.6rem] text-paper">{bike.name}</h3>

        {/* The details only the front card has room for. */}
        <div
          className={`grid transition-[grid-template-rows,opacity] duration-[var(--t-slow)] ease-[var(--ease-out)] ${front ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
        >
          <div className="min-h-0">
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {chips.map((c) => (
                <li
                  key={c}
                  className="rounded-full bg-paper/15 px-2.5 py-1 text-12 text-paper backdrop-blur-sm"
                >
                  {c}
                </li>
              ))}
            </ul>
            <Link
              href={`/fleet/${bike.slug}`}
              tabIndex={front ? undefined : -1}
              className="press text-15 hover:bg-sunken mt-4 flex h-12 items-center justify-center rounded-full bg-paper font-medium text-ink"
            >
              Explore
              <span className="sr-only"> the {bike.name}</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function RoundButton({
  label,
  onClick,
  disabled,
  flip = false,
}: {
  label: string;
  onClick: () => void;
  disabled: boolean;
  flip?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="press border-line-strong inline-flex size-12 items-center justify-center rounded-full border text-ink hover:bg-paper disabled:cursor-not-allowed disabled:opacity-40"
    >
      <svg
        viewBox="0 0 24 24"
        className={`size-5 ${flip ? "rotate-180" : ""}`}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M5 12h14M13 6l6 6-6 6" />
      </svg>
    </button>
  );
}
