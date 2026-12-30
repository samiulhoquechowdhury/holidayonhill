"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Price } from "@/components/currency/Price";
import { stateColours } from "@/config/palette";
import { cn } from "@/lib/cn";
import type { EventCategory } from "@/content/types";
import { formatMonthShort, formatSpan, monthOf } from "./calendar-dates";
import { CATEGORY_LABEL, type EventSummary } from "./types";

/**
 * Every event, as small tiles, five to a row on a wide screen.
 *
 * Small on purpose: the calendar above is how somebody finds a date, and
 * this is how they scan the whole season at once. Each tile carries the date
 * as a badge on the photograph — the one fact every event page is really
 * about — then the name, the place and the price.
 *
 * The kind filter appears only for kinds that have an event, so it can never
 * empty the grid.
 */
export function EventGrid({ events }: { events: EventSummary[] }) {
  const kinds = useMemo(
    () =>
      (Object.keys(CATEGORY_LABEL) as EventCategory[]).filter((k) =>
        events.some((e) => e.category === k),
      ),
    [events],
  );
  const [kind, setKind] = useState<EventCategory | "all">("all");
  const shown =
    kind === "all" ? events : events.filter((e) => e.category === kind);

  return (
    <div>
      {kinds.length > 1 ? (
        <div
          role="group"
          aria-label="Filter by kind"
          className="-mx-[var(--gutter)] mb-8 flex scrollbar-none gap-2 overflow-x-auto px-[var(--gutter)] pb-1 sm:mx-0 sm:flex-wrap sm:px-0"
        >
          {(["all", ...kinds] as const).map((k) => {
            const active = k === kind;
            return (
              <button
                key={k}
                type="button"
                aria-pressed={active}
                onClick={() => setKind(k)}
                className={cn(
                  "min-h-11 shrink-0 cursor-pointer rounded-full border px-4 text-14 transition-colors duration-[var(--dur-micro)] ease-brand",
                  active
                    ? "border-ink bg-ink text-paper"
                    : "border-[var(--ink-hairline-strong)] text-ink-soft hover:border-ink hover:text-ink",
                )}
              >
                {k === "all" ? "Everything" : CATEGORY_LABEL[k]}
              </button>
            );
          })}
        </div>
      ) : null}

      <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {shown.map((event, index) => (
          <li key={event.slug}>
            <EventTile event={event} priority={index < 5} />
          </li>
        ))}
      </ul>
    </div>
  );
}

export function EventTile({
  event,
  priority,
}: {
  event: EventSummary;
  priority?: boolean;
}) {
  return (
    <Link href={`/events/${event.slug}`} className="group block min-w-0">
      <span className="relative block aspect-[4/5] w-full overflow-hidden rounded-[var(--radius-card)] bg-shell">
        <Image
          src={event.image}
          alt={event.imageAlt}
          fill
          priority={priority}
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, (max-width: 1280px) 25vw, 20vw"
          className="object-cover transition-transform duration-[var(--dur-image)] ease-brand motion-safe:group-hover:scale-[1.04]"
        />
        <span className="u-glass absolute top-2.5 left-2.5 grid min-w-12 place-items-center rounded-[12px] px-2 py-1.5 text-center text-ink">
          <span className="u-label leading-none text-ink-soft">
            {formatMonthShort(monthOf(event.startDate))}
          </span>
          <span className="u-num mt-0.5 font-display text-22 leading-none">
            {Number(event.startDate.slice(8))}
          </span>
        </span>
      </span>

      <span className="u-label mt-3 flex items-center gap-1.5 text-ink-faint">
        <span
          aria-hidden="true"
          className="size-1.5 shrink-0 rounded-full"
          style={{ backgroundColor: stateColours[event.state]?.surface }}
        />
        <span className="truncate">
          {CATEGORY_LABEL[event.category]} · {event.stateName}
        </span>
      </span>
      <span className="mt-1.5 block text-16 leading-snug group-hover:underline">
        {event.name}
      </span>
      <span className="u-num mt-1 block text-14 text-ink-soft">
        {formatSpan(event.startDate, event.endDate)}
      </span>
      <span className="mt-1.5 block text-14">
        {event.fromPrice === 0 ? (
          <span className="text-ink-soft">Free entry</span>
        ) : (
          <>
            <span className="text-ink-faint">From </span>
            <span className="u-num font-medium">
              <Price rupees={event.fromPrice} />
            </span>
          </>
        )}
      </span>
    </Link>
  );
}
