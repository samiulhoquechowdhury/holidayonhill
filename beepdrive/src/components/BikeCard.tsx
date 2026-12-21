import Link from "next/link";
import { categoryLabel, rupees, type Bike } from "@/lib/fleet";

/**
 * One bike in a grid.
 *
 * ## What is on it, and why that
 *
 * The day rate, big, because it is the thing being compared. Then the four
 * facts that decide whether this is the right machine — gears or not, engine
 * size, mileage, and the kilometre allowance — and the deposit, which is the
 * number people are most often surprised by at the counter. Everything else
 * is on the bike's own page.
 *
 * The photograph is a plain `<img>`, not `next/image`. The files live on the
 * API's Railway volume and are reached through a rewrite, so the optimiser
 * would have to be told about a remote pattern it then fetches over the
 * network on every cold render; the images are already WebP at known widths
 * because the admin's uploader made them that way. The cost of the plain tag
 * is no automatic srcset, which is why `sizes` is set by hand below.
 */
export function BikeCard({ bike }: { bike: Bike }) {
  const unlimited = bike.kmPerDayIncluded === null;

  return (
    <article className="group border-line flex flex-col overflow-hidden rounded-[var(--radius-card)] border bg-paper transition-shadow hover:shadow-[0_2px_20px_-12px_rgb(0_0_0/0.35)]">
      <Link href={`/fleet/${bike.slug}`} className="block">
        <div className="bg-sunken relative aspect-[4/3] overflow-hidden">
          {bike.image ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={bike.image}
              alt={bike.heroAlt}
              loading="lazy"
              className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            /*
             * No photograph yet. An empty grey box with the model name is
             * honest; a stock photograph of a different bike is not, and the
             * customer finds out at the counter.
             */
            <div className="flex size-full items-center justify-center px-6 text-center">
              <span className="text-13 text-ink-faint">
                Photograph coming — ask us for one
              </span>
            </div>
          )}

          <span className="absolute top-3 left-3 rounded-full bg-paper/95 px-2.5 py-1 text-12 font-medium">
            {categoryLabel(bike.category)}
          </span>
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="text-16 font-semibold">
          <Link href={`/fleet/${bike.slug}`} className="hover:underline">
            {bike.name}
          </Link>
        </h3>
        <p className="text-13 mt-1 text-ink-soft">{bike.strapline}</p>

        <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 text-12 text-ink-soft">
          <div className="flex gap-1.5">
            <dt className="sr-only">Transmission</dt>
            <dd>
              {bike.transmission === "automatic" ? "Automatic" : "Geared"}
            </dd>
          </div>
          <div className="flex gap-1.5">
            <dt className="sr-only">Engine</dt>
            <dd className="tnum">
              {bike.engineCc === null ? "Electric" : `${bike.engineCc}cc`}
            </dd>
          </div>
          <div className="flex gap-1.5">
            <dt className="sr-only">Mileage</dt>
            <dd className="tnum">
              {bike.mileageKmpl === null ? "—" : `${bike.mileageKmpl} km/l`}
            </dd>
          </div>
          <div className="flex gap-1.5">
            <dt className="sr-only">Kilometres a day</dt>
            <dd className="tnum">
              {unlimited ? "Unlimited km" : `${bike.kmPerDayIncluded} km/day`}
            </dd>
          </div>
        </dl>

        <div className="border-line mt-4 flex items-end justify-between gap-3 border-t pt-3.5">
          <p>
            <span className="tnum text-22 font-semibold">
              {rupees(bike.pricePerDay)}
            </span>
            <span className="text-13 text-ink-soft"> / day</span>
            <span className="tnum block text-12 text-ink-faint">
              + {rupees(bike.deposit)} deposit, refundable
            </span>
          </p>

          <Link
            href={`/fleet/${bike.slug}`}
            className="border-line-strong hover:bg-sunken rounded-[var(--radius-input)] border px-3.5 py-2 text-14 font-medium whitespace-nowrap transition-colors"
          >
            Details
          </Link>
        </div>
      </div>
    </article>
  );
}
