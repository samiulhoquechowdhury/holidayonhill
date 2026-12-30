import Link from "next/link";
import {
  categoryLabel,
  rupees,
  type Availability,
  type Bike,
  type BikeStatus,
} from "@/lib/fleet";
import { describeStatus, friendlyWhen } from "@/lib/availability";
import { AvailabilityBadge } from "@/components/AvailabilityBadge";
import { bikePhoto } from "@/lib/photo";
import { ArrowDisc } from "@/components/home/Parts";

/**
 * One bike in the fleet grid.
 *
 * The day rate, big, because it is the thing being compared. Then the four
 * facts that decide whether this is the right machine — gears or not, engine
 * size, mileage and the kilometre allowance — and the deposit, which is the
 * number people are most often surprised by at the counter.
 *
 * The photograph is the office's own upload when there is one, otherwise a
 * stock photo of the same model (`lib/photo.ts`).
 */
export function BikeCard({
  bike,
  quote,
  status,
  query = "",
}: {
  bike: Bike;
  /** Whether it is free right now, from the office's board. */
  status?: BikeStatus;
  /** What these dates cost on this bike, when the fleet was searched. */
  quote?: Availability;
  /** `?from=…&to=…`, so the bike's page opens on the same dates. */
  query?: string;
}) {
  const unlimited = bike.kmPerDayIncluded === null;
  const href = `/fleet/${bike.slug}${query}`;
  const soldOut = quote !== undefined && quote.unitsAvailable === 0;
  const photo = bikePhoto(bike);

  const specs = [
    bike.transmission === "automatic" ? "Automatic" : "Geared",
    bike.engineCc === null ? "Electric" : `${bike.engineCc}cc`,
    bike.mileageKmpl === null ? null : `${bike.mileageKmpl} km/l`,
    unlimited ? "Unlimited km" : `${bike.kmPerDayIncluded} km/day`,
  ].filter((s): s is string => s !== null);

  return (
    <article className="group border-line hover:border-line-strong relative flex flex-col overflow-hidden rounded-[1.75rem] border bg-paper transition-[border-color,transform] duration-[var(--t-med)] ease-[var(--ease-out)] hover:-translate-y-1">
      <Link href={href} className="block" tabIndex={-1} aria-hidden="true">
        <div className="bg-sunken relative aspect-[4/3] overflow-hidden">
          {photo ? (
            /* eslint-disable-next-line @next/next/no-img-element -- local WebP or API path */
            <img
              src={photo.small}
              alt=""
              loading="lazy"
              className="size-full object-cover transition-transform duration-[1200ms] ease-[var(--ease-out)] group-hover:scale-[1.06]"
              style={{ objectPosition: photo.focus }}
            />
          ) : (
            <div className="text-13 flex size-full items-center justify-center px-6 text-center text-ink-faint">
              Photograph coming — ask us for one
            </div>
          )}
          <span
            aria-hidden="true"
            className="absolute inset-0 bg-linear-to-t from-paper via-transparent to-transparent"
          />
          <span className="glass text-bone absolute top-4 left-4 rounded-full px-3 py-1.5 text-12 font-medium">
            {categoryLabel(bike.category)}
          </span>
        </div>
      </Link>

      <div className="flex flex-1 flex-col px-6 pb-6">
        <h3 className="display text-[1.85rem] leading-none">
          <Link
            href={href}
            className="after:absolute after:inset-0 after:content-['']"
          >
            {bike.name}
          </Link>
        </h3>
        <p className="mt-2 text-14 text-ink-soft">{bike.strapline}</p>

        <ul className="mt-4 flex flex-wrap gap-1.5">
          {specs.map((s) => (
            <li
              key={s}
              className="tnum border-line rounded-full border px-2.5 py-1 text-12 text-ink-soft"
            >
              {s}
            </li>
          ))}
        </ul>

        {quote ? (
          <p
            className={`text-13 mt-4 rounded-[0.9rem] px-3.5 py-2.5 ${soldOut ? "bg-[var(--color-flag-wash)] text-[var(--color-flag)]" : "bg-[var(--color-beep-wash)] text-ink"}`}
          >
            {soldOut ? (
              <>
                Not free for these dates
                {quote.nextFreeAt ? (
                  <span className="block text-ink-soft">
                    Free from {friendlyWhen(quote.nextFreeAt)}
                  </span>
                ) : null}
              </>
            ) : (
              <>
                <strong className="tnum font-semibold text-[var(--color-beep-ink)]">
                  {rupees(quote.total)}
                </strong>{" "}
                for {quote.days} {quote.days === 1 ? "day" : "days"} ·{" "}
                <span className="tnum">
                  {quote.unitsAvailable} of {quote.unitsTotal}
                </span>{" "}
                free
              </>
            )}
          </p>
        ) : (
          <div className="mt-4">
            <AvailabilityBadge text={describeStatus(status)} size="sm" />
          </div>
        )}

        <div aria-hidden="true" className="min-h-5 flex-1" />
        <div className="border-line flex items-end justify-between gap-3 border-t pt-4">
          <p>
            <span className="tnum text-28 font-semibold">
              {rupees(bike.pricePerDay)}
            </span>
            <span className="text-13 text-ink-soft"> / day</span>
            <span className="tnum block text-12 text-ink-faint">
              + {rupees(bike.deposit)} deposit, refundable
            </span>
          </p>
          <ArrowDisc className="size-12" />
        </div>
      </div>
    </article>
  );
}
