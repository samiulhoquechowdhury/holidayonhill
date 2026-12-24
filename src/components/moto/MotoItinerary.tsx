"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";
import { formatShort, formatWeekday } from "@/lib/date";
import type { ItineraryDay } from "@/content/types";

type DatedDay = ItineraryDay & { date: string };

const MEALS: Record<ItineraryDay["meals"], string> = {
  "full-board": "All meals",
  "half-board": "Breakfast and dinner",
  breakfast: "Breakfast",
  none: "Meals on your own",
};

/**
 * An expedition's days, laid out exactly as the trip planner lays out a
 * trip's: a strip of dates to jump between, then one card per day with the
 * day number as a badge that fills with the route's colour when opened.
 *
 * Read-only — an expedition's route is fixed — so a day opens to what
 * happens, how far, how high and where the night is, and nothing to choose.
 */
export function MotoItinerary({
  days,
  colour,
}: {
  days: DatedDay[];
  /** The route's state colour, as a CSS value. */
  colour: string;
}) {
  const [open, setOpen] = useState<number[]>(days[0] ? [days[0].day] : []);
  const allOpen = open.length === days.length;

  function jumpTo(day: number) {
    setOpen((current) => (current.includes(day) ? current : [...current, day]));
    requestAnimationFrame(() =>
      document
        .getElementById(`moto-day-${day}`)
        ?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  }

  return (
    <div className="min-w-0">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="-mx-[var(--gutter)] flex scrollbar-none gap-1.5 overflow-x-auto px-[var(--gutter)] pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          {days.map((day) => {
            const isOpen = open.includes(day.day);
            return (
              <button
                key={day.day}
                type="button"
                onClick={() => jumpTo(day.day)}
                aria-label={`Day ${day.day}, ${formatWeekday(day.date)} ${formatShort(day.date)}`}
                className={cn(
                  "u-label flex min-h-10 shrink-0 cursor-pointer items-center rounded-full border px-3.5",
                  "transition-colors duration-[var(--dur-micro)] ease-brand",
                  isOpen
                    ? "border-transparent text-night-text"
                    : "border-[var(--ink-hairline)] text-ink-soft hover:border-[var(--ink-hairline-strong)]",
                )}
                style={isOpen ? { backgroundColor: colour } : undefined}
              >
                <span className="u-num whitespace-nowrap">
                  {formatShort(day.date)}
                </span>
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => setOpen(allOpen ? [] : days.map((d) => d.day))}
          className="u-label min-h-10 shrink-0 cursor-pointer px-1 text-ink underline underline-offset-4"
        >
          {allOpen ? "Collapse all" : "Open every day"}
        </button>
      </div>

      <ol className="flex flex-col gap-3">
        {days.map((day) => {
          const isOpen = open.includes(day.day);
          const panelId = `moto-day-panel-${day.day}`;
          return (
            <li
              key={day.day}
              id={`moto-day-${day.day}`}
              className={cn(
                "scroll-mt-[calc(var(--header-h)+1rem)] rounded-[var(--radius-card)] border bg-paper",
                "transition-[border-color,box-shadow] duration-[var(--dur)] ease-brand",
                isOpen
                  ? "shadow-[0_18px_48px_-28px_rgb(46_42_36/0.35)]"
                  : "border-[var(--ink-hairline)] hover:border-[var(--ink-hairline-strong)]",
              )}
              style={isOpen ? { borderColor: colour } : undefined}
            >
              <h3>
                <button
                  type="button"
                  onClick={() =>
                    setOpen((current) =>
                      current.includes(day.day)
                        ? current.filter((d) => d !== day.day)
                        : [...current, day.day],
                    )
                  }
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  className="flex w-full cursor-pointer items-center gap-4 p-4 text-left sm:gap-5 sm:p-5"
                >
                  <span
                    className={cn(
                      "u-num grid size-11 shrink-0 place-items-center rounded-full border text-16",
                      "transition-colors duration-[var(--dur-micro)] ease-brand",
                      isOpen
                        ? "border-transparent text-night-text"
                        : "border-[var(--ink-hairline-strong)]",
                    )}
                    style={isOpen ? { backgroundColor: colour } : undefined}
                  >
                    {day.day}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-18 leading-snug font-medium sm:text-22">
                      {day.title}
                    </span>
                    <span className="u-label mt-1.5 flex flex-col gap-1 text-ink-faint sm:flex-row sm:items-center sm:gap-2">
                      <span className="u-num">
                        {formatWeekday(day.date)} {formatShort(day.date)}
                      </span>
                      <span aria-hidden="true" className="max-sm:hidden">
                        ·
                      </span>
                      <span>
                        {day.stay ? `Night in ${day.stay}` : "Ride ends"}
                      </span>
                    </span>
                  </span>
                  <span
                    aria-hidden="true"
                    className="grid size-9 shrink-0 place-items-center rounded-full border border-[var(--ink-hairline)]"
                  >
                    <svg
                      viewBox="0 0 16 16"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className={cn(
                        "size-3.5 transition-transform duration-[var(--dur-micro)] ease-brand",
                        isOpen && "rotate-180",
                      )}
                    >
                      <path d="M3.5 6 8 10.5 12.5 6" />
                    </svg>
                  </span>
                </button>
              </h3>

              <div
                id={panelId}
                hidden={!isOpen}
                className="border-t border-[var(--ink-hairline)] px-4 pt-5 pb-6 sm:px-5 sm:pb-7"
              >
                <p className="max-w-prose text-16 text-ink-soft">
                  {day.summary}
                </p>
                <ul className="mt-4 flex flex-wrap gap-1.5">
                  <Fact>{MEALS[day.meals]}</Fact>
                  {day.distanceKm ? (
                    <Fact>{day.distanceKm} km in the saddle</Fact>
                  ) : null}
                  {day.altitude ? (
                    <Fact warn={day.altitude >= 3500}>
                      {day.altitude.toLocaleString("en-IN")} m
                    </Fact>
                  ) : null}
                  {day.highlights.map((highlight) => (
                    <Fact key={highlight}>{highlight}</Fact>
                  ))}
                </ul>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function Fact({
  children,
  warn = false,
}: {
  children: React.ReactNode;
  warn?: boolean;
}) {
  return (
    <li
      className={cn(
        "rounded-full px-3 py-1.5 text-12 leading-none",
        warn
          ? "bg-[color-mix(in_srgb,var(--ember)_13%,transparent)] text-ember-ink"
          : "bg-[rgb(46_42_36/0.055)] text-ink-soft",
      )}
    >
      {children}
    </li>
  );
}
