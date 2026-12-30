"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { Price } from "@/components/currency/Price";
import { stateColours } from "@/config/palette";
import { cn } from "@/lib/cn";
import { EASE } from "@/lib/motion";
import {
  addDaysISO,
  formatDayLong,
  formatMonthLong,
  formatMonthShort,
  formatSpan,
  monthGrid,
  monthOf,
  shiftMonth,
  type MonthKey,
} from "./calendar-dates";
import { CATEGORY_LABEL, type EventSummary } from "./types";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/**
 * The events calendar, the hero of the events page.
 *
 * A month view in the manner of a good calendar app: six steady rows, the
 * days an event runs on filled in, the event names written into the days on
 * a screen wide enough to read them and shown as dots where it is not.
 * Choosing a day lists what is on that day directly beneath, so the answer
 * to "what is on when I am there" is one click from the top of the page.
 *
 * It opens on the next thing happening, not on today — a calendar that
 * opens on an empty month makes the page look empty. Months can be paged
 * with the arrows or picked from the strip above, which also shows how many
 * events each month has, and the arrow keys move through days the way they
 * do in any calendar.
 */
export function EventsCalendar({
  events,
  today,
}: {
  events: EventSummary[];
  /** ISO date, from the server, so the first render matches on both sides. */
  today: string;
}) {
  const reduce = useReducedMotion();

  /** Events by every day they run on. */
  const byDay = useMemo(() => {
    const map = new Map<string, EventSummary[]>();
    for (const event of events) {
      let day = event.startDate;
      // Guard against an end date before the start, which the admin allows.
      for (let i = 0; i < 120 && day <= event.endDate; i++) {
        const list = map.get(day) ?? [];
        list.push(event);
        map.set(day, list);
        day = addDaysISO(day, 1);
      }
      if (!map.has(event.startDate)) map.set(event.startDate, [event]);
    }
    return map;
  }, [events]);

  const upcoming = useMemo(
    () => events.filter((e) => e.endDate >= today),
    [events, today],
  );

  /* The months worth paging through: this one, and every one with an event. */
  const months = useMemo(() => {
    const set = new Set<MonthKey>([monthOf(today)]);
    for (const e of upcoming) {
      let m = monthOf(e.startDate);
      const last = monthOf(e.endDate);
      for (let i = 0; i < 12 && m <= last; i++) {
        set.add(m);
        m = shiftMonth(m, 1);
      }
    }
    const sorted = [...set].sort();
    // Fill gaps, so paging month by month never skips one.
    const out: MonthKey[] = [];
    for (
      let m = sorted[0];
      m <= sorted[sorted.length - 1];
      m = shiftMonth(m, 1)
    ) {
      out.push(m);
    }
    return out;
  }, [upcoming, today]);

  const countByMonth = useMemo(() => {
    const counts = new Map<MonthKey, number>();
    for (const e of upcoming) {
      const m = monthOf(e.startDate < today ? today : e.startDate);
      counts.set(m, (counts.get(m) ?? 0) + 1);
    }
    return counts;
  }, [upcoming, today]);

  const firstDay = byDay.has(today) ? today : (upcoming[0]?.startDate ?? today);

  const [selected, setSelected] = useState(firstDay);
  const [month, setMonth] = useState<MonthKey>(monthOf(firstDay));
  const [direction, setDirection] = useState(0);
  const gridRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);

  /* Keep the chosen month in view in the strip, without moving the page. */
  useEffect(() => {
    const strip = stripRef.current;
    const pill = strip?.querySelector<HTMLElement>(`[data-month="${month}"]`);
    if (!strip || !pill) return;
    const left = pill.offsetLeft - (strip.clientWidth - pill.clientWidth) / 2;
    strip.scrollTo({ left, behavior: reduce ? "auto" : "smooth" });
  }, [month, reduce]);

  const monthIndex = months.indexOf(month);
  const canPrev = monthIndex > 0;
  const canNext = monthIndex >= 0 && monthIndex < months.length - 1;

  function goToMonth(next: MonthKey, select?: string) {
    setDirection(next > month ? 1 : next < month ? -1 : 0);
    setMonth(next);
    if (select) {
      setSelected(select);
    } else {
      // Land on the first event of that month, or its first day.
      const first = upcoming.find(
        (e) =>
          monthOf(e.startDate) === next ||
          (e.startDate < `${next}-01` && e.endDate >= `${next}-01`),
      );
      setSelected(
        first
          ? first.startDate < `${next}-01`
            ? `${next}-01`
            : first.startDate
          : `${next}-01`,
      );
    }
  }

  function pick(day: string) {
    if (monthOf(day) !== month) {
      if (!months.includes(monthOf(day))) return;
      goToMonth(monthOf(day), day);
      return;
    }
    setSelected(day);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const step: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
    };
    const by = step[event.key];
    if (by === undefined) return;
    event.preventDefault();
    const next = addDaysISO(selected, by);
    if (!months.includes(monthOf(next))) return;
    pick(next);
    // Focus follows the selection once the cell is rendered.
    requestAnimationFrame(() =>
      gridRef.current
        ?.querySelector<HTMLButtonElement>(`[data-day="${next}"]`)
        ?.focus(),
    );
  }

  const days = monthGrid(month);
  const onDay = byDay.get(selected) ?? [];
  const nextAfter = upcoming.find((e) => e.startDate > selected);

  return (
    <div>
      {/* --- Month strip ----------------------------------------------- */}
      <div
        ref={stripRef}
        className="relative -mx-[var(--gutter)] flex scrollbar-none gap-2 overflow-x-auto px-[var(--gutter)] pb-1"
        role="tablist"
        aria-label="Months"
      >
        {months.map((m) => {
          const count = countByMonth.get(m) ?? 0;
          const active = m === month;
          return (
            <button
              key={m}
              data-month={m}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => goToMonth(m)}
              className={cn(
                "flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full border px-4 text-14 transition-colors duration-[var(--dur-micro)] ease-brand",
                active
                  ? "border-ink bg-ink text-paper"
                  : "border-[var(--ink-hairline-strong)] text-ink-soft hover:border-ink hover:text-ink",
              )}
            >
              <span>
                {formatMonthShort(m)}{" "}
                <span className={active ? "text-paper/60" : "text-ink-faint"}>
                  {m.slice(2, 4)}
                </span>
              </span>
              {count > 0 ? (
                <span
                  className={cn(
                    "u-num grid min-w-5 place-items-center rounded-full px-1.5 text-12",
                    active ? "bg-paper text-ink" : "bg-shell text-ink",
                  )}
                >
                  {count}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* --- The month ----------------------------------------------- */}
      <div className="mt-6 overflow-hidden rounded-[var(--radius-frame)] border border-[var(--ink-hairline)] bg-paper shadow-[var(--shadow-soft)]">
        <div className="flex items-center justify-between gap-4 border-b border-[var(--ink-hairline)] px-5 py-5 sm:px-8 sm:py-6">
          <h2 className="font-display text-28 sm:text-36" aria-live="polite">
            {formatMonthLong(month)}
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => goToMonth(monthOf(firstDay), firstDay)}
              className="u-label hidden min-h-11 cursor-pointer rounded-full border border-[var(--ink-hairline-strong)] px-4 text-ink-soft transition-colors hover:border-ink hover:text-ink sm:inline-flex sm:items-center"
            >
              Next up
            </button>
            <NavArrow
              label="Previous month"
              disabled={!canPrev}
              onClick={() => canPrev && goToMonth(months[monthIndex - 1])}
              flip
            />
            <NavArrow
              label="Next month"
              disabled={!canNext}
              onClick={() => canNext && goToMonth(months[monthIndex + 1])}
            />
          </div>
        </div>

        <div className="px-2 pb-3 sm:px-5 sm:pb-5">
          <div aria-hidden="true" className="grid grid-cols-7 py-3 text-center">
            {WEEKDAYS.map((d) => (
              <span key={d} className="u-label text-ink-faint">
                <span className="sm:hidden">{d.charAt(0)}</span>
                <span className="hidden sm:inline">{d}</span>
              </span>
            ))}
          </div>

          <AnimatePresence mode="popLayout" initial={false} custom={direction}>
            <motion.div
              key={month}
              ref={gridRef}
              role="grid"
              aria-label={formatMonthLong(month)}
              onKeyDown={onKeyDown}
              custom={direction}
              initial={
                reduce ? { opacity: 0 } : { opacity: 0, x: direction * 24 }
              }
              animate={{ opacity: 1, x: 0 }}
              exit={
                reduce ? { opacity: 0 } : { opacity: 0, x: direction * -24 }
              }
              transition={{ duration: 0.28, ease: EASE }}
              className="grid grid-cols-7 gap-1 sm:gap-1.5"
            >
              {days.map((day) => {
                const inMonth = monthOf(day) === month;
                const list = byDay.get(day) ?? [];
                const has = list.length > 0;
                const isSelected = day === selected;
                const isToday = day === today;
                const past = day < today;
                return (
                  <button
                    key={day}
                    type="button"
                    role="gridcell"
                    data-day={day}
                    tabIndex={isSelected ? 0 : -1}
                    aria-selected={isSelected}
                    aria-label={`${formatDayLong(day)}${
                      has
                        ? `, ${list.length} ${list.length === 1 ? "event" : "events"}: ${list.map((e) => e.name).join(", ")}`
                        : ", nothing on"
                    }`}
                    onClick={() => pick(day)}
                    className={cn(
                      "group relative flex h-14 cursor-pointer flex-col items-center rounded-[14px] p-1.5 text-left transition-[background-color,box-shadow,color] duration-[var(--dur-micro)] ease-brand sm:h-24 sm:items-stretch sm:p-2.5 lg:h-28",
                      "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
                      !inMonth && "opacity-35",
                      isSelected
                        ? "bg-ink text-paper shadow-[var(--shadow-soft)]"
                        : has
                          ? "bg-[color-mix(in_srgb,var(--clay)_26%,var(--paper))] text-ink ring-1 ring-[color-mix(in_srgb,var(--clay)_45%,transparent)] ring-inset hover:bg-[color-mix(in_srgb,var(--clay)_38%,var(--paper))]"
                          : "text-ink hover:bg-shell",
                      past && !isSelected && !has && "text-ink-faint",
                    )}
                  >
                    <span
                      className={cn(
                        "u-num grid size-7 place-items-center rounded-full text-14 sm:text-16",
                        isToday && !isSelected && "bg-clay text-paper",
                        isToday && isSelected && "bg-paper text-ink",
                      )}
                    >
                      {Number(day.slice(8))}
                    </span>

                    {/* Names where there is room to read them. */}
                    {has ? (
                      <span className="mt-1 hidden min-w-0 flex-col gap-1 sm:flex">
                        {list.slice(0, 2).map((e) => (
                          <span
                            key={e.slug}
                            className={cn(
                              "flex min-w-0 items-center gap-1.5 text-12 leading-tight",
                              isSelected ? "text-paper/90" : "text-ink",
                            )}
                          >
                            <span
                              aria-hidden="true"
                              className="size-1.5 shrink-0 rounded-full"
                              style={{
                                backgroundColor: stateColours[e.state]?.surface,
                              }}
                            />
                            <span className="hidden truncate lg:block">
                              {e.name}
                            </span>
                          </span>
                        ))}
                        {list.length > 2 ? (
                          <span
                            className={cn(
                              "text-12",
                              isSelected ? "text-paper/70" : "text-ink-faint",
                            )}
                          >
                            +{list.length - 2} more
                          </span>
                        ) : null}
                      </span>
                    ) : null}

                    {/* Dots where there is not. */}
                    {has ? (
                      <span
                        aria-hidden="true"
                        className="mt-auto flex gap-0.5 sm:hidden"
                      >
                        {list.slice(0, 3).map((e) => (
                          <span
                            key={e.slug}
                            className="size-1 rounded-full"
                            style={{
                              backgroundColor: isSelected
                                ? "var(--paper)"
                                : stateColours[e.state]?.surface,
                            }}
                          />
                        ))}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* --- The chosen day ------------------------------------------- */}
      <section aria-live="polite" className="mt-8">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
          <h3 className="text-22 sm:text-28">{formatDayLong(selected)}</h3>
          <p className="u-label text-ink-faint">
            {onDay.length > 0
              ? `${onDay.length} ${onDay.length === 1 ? "event" : "events"} on this day`
              : "Nothing on this day"}
          </p>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={selected}
            initial={{ opacity: 0, y: reduce ? 0 : 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: EASE }}
            className="mt-5"
          >
            {onDay.length > 0 ? (
              <ul className="grid gap-3 lg:grid-cols-2">
                {onDay.map((event) => (
                  <li key={event.slug}>
                    <DayEvent event={event} />
                  </li>
                ))}
              </ul>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-card)] bg-shell px-6 py-5">
                <p className="text-16 text-ink-soft">
                  {nextAfter
                    ? `The next one after this is ${nextAfter.name}, from ${formatSpan(nextAfter.startDate, nextAfter.endDate)}.`
                    : "Nothing else is listed after this date yet."}
                </p>
                {nextAfter ? (
                  <button
                    type="button"
                    onClick={() => pick(nextAfter.startDate)}
                    className="inline-flex min-h-11 cursor-pointer items-center rounded-full bg-ink px-5 text-14 text-paper transition-opacity hover:opacity-90"
                  >
                    Show {nextAfter.name}
                  </button>
                ) : null}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </section>
    </div>
  );
}

function NavArrow({
  label,
  onClick,
  disabled,
  flip,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  flip?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-11 cursor-pointer place-items-center rounded-full border border-[var(--ink-hairline-strong)] text-ink transition-colors duration-[var(--dur-micro)] ease-brand hover:border-ink hover:bg-shell disabled:cursor-default disabled:opacity-35 disabled:hover:bg-transparent"
    >
      <svg
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={cn("size-4", flip && "rotate-180")}
      >
        <path d="M6 3.5 10.5 8 6 12.5" />
      </svg>
    </button>
  );
}

/** One event on the chosen day: enough to decide, and the way in. */
function DayEvent({ event }: { event: EventSummary }) {
  return (
    <Link
      href={`/events/${event.slug}`}
      className="group flex gap-4 rounded-[var(--radius-card)] border border-[var(--ink-hairline)] bg-paper p-3 transition-[border-color,box-shadow] duration-[var(--dur-micro)] ease-brand hover:border-[var(--ink-hairline-strong)] hover:shadow-[var(--shadow-soft)] sm:gap-5"
    >
      <span className="relative block aspect-[4/5] w-24 shrink-0 overflow-hidden rounded-[14px] bg-shell sm:w-32">
        <Image
          src={event.image}
          alt={event.imageAlt}
          fill
          sizes="128px"
          className="object-cover transition-transform duration-[var(--dur-image)] ease-brand motion-safe:group-hover:scale-[1.04]"
        />
      </span>
      <span className="flex min-w-0 flex-1 flex-col py-1 pr-2">
        <span className="u-label flex items-center gap-2 text-ink-faint">
          <span
            aria-hidden="true"
            className="size-1.5 rounded-full"
            style={{ backgroundColor: stateColours[event.state]?.surface }}
          />
          {CATEGORY_LABEL[event.category]} · {event.stateName}
        </span>
        <span className="mt-2 block text-18 leading-snug group-hover:underline sm:text-22">
          {event.name}
        </span>
        <span className="mt-1 line-clamp-2 text-14 text-ink-soft">
          {event.strapline}
        </span>
        <span className="mt-auto flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 pt-3">
          <span className="u-num text-14 text-ink">
            {formatSpan(event.startDate, event.endDate)}
            <span className="text-ink-faint"> · {event.locality}</span>
          </span>
          <span className="text-14">
            {event.fromPrice === 0 ? (
              "Free entry"
            ) : (
              <>
                <span className="text-ink-faint">From </span>
                <span className="u-num font-medium">
                  <Price rupees={event.fromPrice} />
                </span>
              </>
            )}
          </span>
        </span>
      </span>
    </Link>
  );
}
