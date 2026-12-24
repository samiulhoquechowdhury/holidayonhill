import type { Metadata } from "next";
import { EventsCalendar } from "@/components/events/EventsCalendar";
import { EventGrid } from "@/components/events/EventGrid";
import type { EventSummary } from "@/components/events/types";
import { getDestinationName } from "@/content/destinations";
import { eventShots } from "@/config/showcase";
import { getEvents } from "@/lib/content-db";

export const metadata: Metadata = {
  alternates: { canonical: "/events" },
  title: "Festivals and events",
  description:
    "Hornbill, Ziro, Bihu, Wangala, Chapchar Kut and more — a calendar of festivals and events across Northeast India, with tickets and permits handled.",
};

/**
 * Festivals and events.
 *
 * The page is a calendar first, because timing is the whole reason anyone is
 * here: nobody goes to Hornbill because it is in Nagaland, they go because
 * it is December. The hero *is* the calendar — a month view with every event
 * day marked, and the day you choose listed beneath it.
 *
 * Under it, every coming event as small tiles, so the whole season can be
 * scanned in one screen. Everything comes from the `events` table, which the
 * office edits in the admin; a new event appears on the calendar and in the
 * grid the moment it is published.
 */
export default async function EventsPage() {
  const all = await getEvents();
  const today = new Date().toISOString().slice(0, 10);

  const events: EventSummary[] = all.map((event, index) => ({
    slug: event.slug,
    name: event.name,
    strapline: event.strapline,
    state: event.state,
    stateName: getDestinationName(event.state),
    venue: event.venue,
    locality: event.locality,
    startDate: event.startDate,
    endDate: event.endDate < event.startDate ? event.startDate : event.endDate,
    category: event.category,
    fromPrice: event.fromPrice,
    image: event.image ?? eventShots[index % eventShots.length],
    imageAlt: event.heroAlt,
  }));

  const upcoming = events.filter((e) => e.endDate >= today);
  const listed = upcoming.length > 0 ? upcoming : events;
  const states = new Set(upcoming.map((e) => e.state)).size;

  return (
    <>
      <section className="bg-paper pt-[calc(var(--header-h)+2.5rem)] pb-20 lg:pt-[calc(var(--header-h)+4rem)] lg:pb-28">
        <div className="u-container-wide">
          <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-6">
            <div className="max-w-3xl">
              <p className="u-label text-ink-faint">Festivals &amp; events</p>
              <h1 className="mt-4 font-display text-48 leading-[1.02] sm:text-64 lg:text-88">
                Time it <span className="u-accent">right</span>.
              </h1>
              <p className="mt-5 max-w-xl text-18 text-ink-soft">
                The region&apos;s festivals are its best argument, and several
                sell their beds out a year ahead. Pick a day to see what is on.
              </p>
            </div>
            {upcoming.length > 0 ? (
              <dl className="flex gap-10">
                <div>
                  <dt className="u-label text-ink-faint">Coming up</dt>
                  <dd className="u-num mt-1 font-display text-36">
                    {upcoming.length}
                  </dd>
                </div>
                <div>
                  <dt className="u-label text-ink-faint">States</dt>
                  <dd className="u-num mt-1 font-display text-36">{states}</dd>
                </div>
              </dl>
            ) : null}
          </div>

          <div className="mt-12 lg:mt-16">
            <EventsCalendar events={events} today={today} />
          </div>
        </div>
      </section>

      <section className="bg-shell py-20 lg:py-28" aria-labelledby="all-events">
        <div className="u-container-wide">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <h2 id="all-events" className="font-display text-36 lg:text-48">
              {upcoming.length > 0 ? "Every event this season" : "Every event"}
            </h2>
            <p className="u-label text-ink-faint">
              {listed.length} {listed.length === 1 ? "event" : "events"} ·
              tickets and permits handled
            </p>
          </div>
          {listed.length > 0 ? (
            <EventGrid events={listed} />
          ) : (
            <p className="max-w-prose text-16 text-ink-soft">
              The calendar is being filled in for the coming season.
            </p>
          )}
        </div>
      </section>
    </>
  );
}
