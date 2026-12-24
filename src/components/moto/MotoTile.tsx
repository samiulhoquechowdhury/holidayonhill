import Link from "next/link";
import { Media } from "@/components/primitives/Media";
import { getDestinationName } from "@/content/destinations";
import type { MotorcycleTour } from "@/content/types";

const DIFFICULTY: Record<MotorcycleTour["difficulty"], string> = {
  moderate: "Moderate",
  challenging: "Challenging",
  expert: "Expert",
};

/**
 * One expedition, in the same card as a homestay or a café: a square
 * photograph with rounded corners, a glass chip on it, then the place, the
 * name, the facts and a price line. Four to a row, so every listing on the
 * site reads as one family.
 *
 * It is a real link to the route's own page; the booking grid intercepts the
 * click to open the flow in place instead.
 */
export function MotoTile({
  tour,
  priority,
}: {
  tour: MotorcycleTour;
  priority?: boolean;
}) {
  const next = tour.departures.find((d) => d.status !== "sold-out");
  const states = tour.states.map(getDestinationName).join(" & ");
  return (
    <Link
      href={`/motorcycle-tours/${tour.slug}`}
      className="group block min-w-0"
    >
      <span className="relative block aspect-square w-full overflow-hidden rounded-[var(--radius-card)] bg-shell">
        <Media
          src={tour.image}
          alt={tour.heroAlt}
          seed={`/motorcycle-tours/${tour.slug}`}
          region={tour.region}
          aspect="1/1"
          priority={priority}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          imageClassName="transition-transform duration-[var(--dur-image)] ease-brand motion-safe:group-hover:scale-[1.04]"
        />
        <span className="u-glass u-label absolute top-2.5 left-2.5 max-w-[calc(100%-1.25rem)] truncate rounded-full px-3 py-1.5 text-ink sm:top-3 sm:left-3">
          {DIFFICULTY[tour.difficulty]}
        </span>
        {next && next.seatsLeft <= 2 ? (
          <span className="u-glass u-label absolute bottom-2.5 left-2.5 rounded-full px-3 py-1.5 text-clay-ink sm:bottom-3 sm:left-3">
            {next.seatsLeft === 1
              ? "1 seat left"
              : `${next.seatsLeft} seats left`}
          </span>
        ) : null}
      </span>

      <span className="u-label mt-3 block truncate text-ink-faint sm:mt-4">
        {tour.days} days in {states}
      </span>
      <span className="mt-1.5 block text-16 leading-snug group-hover:underline sm:text-18">
        {tour.title}
      </span>
      <span className="u-label mt-1.5 block truncate text-ink-faint">
        {tour.distanceKm.toLocaleString("en-IN")} km ·{" "}
        {tour.maxAltitude.toLocaleString("en-IN")} m high · support truck
      </span>
      <span className="mt-2 block text-14 sm:mt-3 sm:text-16">
        <span className="text-ink-soft">
          {next ? "Priced on your dates" : "Departures to be announced"}
        </span>
      </span>
    </Link>
  );
}
