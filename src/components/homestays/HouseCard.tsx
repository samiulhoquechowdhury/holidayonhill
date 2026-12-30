import Image from "next/image";
import Link from "next/link";
import { Price } from "@/components/currency/Price";
import type { Homestay, MealPlan } from "@/content/types";

export const MEALS: Record<MealPlan, string> = {
  "full-board": "All meals",
  "half-board": "Breakfast and dinner",
  breakfast: "Breakfast",
  none: "No meals",
};

/**
 * One house, in Airbnb's reading order.
 *
 * The one card for a homestay anywhere on the site — the index, the
 * "other houses nearby" row on a house's own page — so a house looks the
 * same wherever it is listed.
 *
 * Kind and place, then rating, then the name, then what you get, then the
 * rate. The photograph is square because a column of square images is what
 * makes a grid scan as a grid — the houses are different shapes and the
 * crop is what stops that showing.
 */
export function HouseCard({
  stay,
  priority,
  sizes = "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw",
}: {
  stay: Homestay;
  priority?: boolean;
  sizes?: string;
}) {
  return (
    <Link href={`/homestays/${stay.slug}`} className="group block min-w-0">
      <span className="relative block aspect-square w-full overflow-hidden rounded-[var(--radius-card)] bg-shell">
        <Image
          src={stay.image ?? ""}
          alt={stay.heroAlt}
          fill
          priority={priority}
          sizes={sizes}
          className="object-cover transition-transform duration-[var(--dur-image)] ease-brand motion-safe:group-hover:scale-[1.04]"
        />
        {stay.mealsIncluded === "full-board" ? (
          <span className="u-glass u-label absolute top-2.5 left-2.5 max-w-[calc(100%-1.25rem)] truncate rounded-full px-3 py-1.5 text-ink sm:top-3 sm:left-3">
            All meals
          </span>
        ) : null}
      </span>

      <span className="mt-3 flex items-baseline justify-between gap-3 sm:mt-4">
        <span className="u-label min-w-0 truncate text-ink-faint">
          Homestay in {stay.locality.split(",")[0]}
        </span>
        {/* Only where there are real reviews behind it. An unrated house
            shows nothing rather than a zero or an invented score. */}
        {stay.rating !== undefined ? (
          <span className="u-num shrink-0 text-14">
            <span aria-hidden="true" className="text-clay-ink">
              ★
            </span>{" "}
            {stay.rating.toFixed(1)}
            {stay.reviewCount !== undefined ? (
              <span className="text-ink-faint"> ({stay.reviewCount})</span>
            ) : null}
          </span>
        ) : null}
      </span>

      <span className="mt-1.5 block text-16 leading-snug group-hover:underline sm:text-18">
        {stay.name}
      </span>

      {/* Built from whatever the house has told us, joined with middots, and
          omitted entirely when that is nothing. */}
      {(() => {
        const meta = [
          stay.bedrooms
            ? `${stay.bedrooms} ${stay.bedrooms === 1 ? "room" : "rooms"}`
            : null,
          stay.maxGuests ? `sleeps ${stay.maxGuests}` : null,
          stay.mealsIncluded ? MEALS[stay.mealsIncluded] : null,
        ].filter(Boolean);
        return meta.length > 0 ? (
          <span className="u-label mt-1.5 block truncate text-ink-faint">
            {meta.join(" · ")}
          </span>
        ) : null;
      })()}

      {/*
        A rate, or nothing at all.

        These four houses are real businesses whose nightly rates we have not
        been given, and a figure here would be a price somebody could hold us
        to. The unpriced branch briefly read "Rate on request / We will
        confirm it with the house", which put two lines of apology on every
        card on the page for a fact the card can simply not mention. The
        enquiry panel on the detail page says it once, where somebody is
        actually deciding.
      */}
      {stay.fromPrice !== undefined ? (
        <>
          <span className="mt-2 block text-14 sm:mt-3 sm:text-16">
            <span className="u-num font-medium">
              <Price rupees={stay.fromPrice} />
            </span>{" "}
            <span className="text-ink-soft">a night</span>
          </span>
          <span className="u-label mt-1 block text-ink-faint">
            Nothing payable to book
          </span>
        </>
      ) : null}
    </Link>
  );
}
