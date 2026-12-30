import Link from "next/link";
import { Media } from "@/components/primitives/Media";
import { Price } from "@/components/currency/Price";
import { ACTIVITY_CATEGORIES } from "@/content/activities";
import { activityShots } from "@/config/showcase";
import type { Activity } from "@/content/types";

/** "In the city" beats "0 km", and "50 km out" beats "50". */
export function distanceLabel(km: number): string {
  return km === 0 ? "In the city" : `${km} km out`;
}

/**
 * One activity, in the card every listing on the site uses: a square
 * photograph with rounded corners and a glass chip, then the facts, the name
 * and the price. Four to a row on a laptop, two on a phone.
 */
export function ActivityTile({
  activity,
  priority,
}: {
  activity: Activity;
  priority?: boolean;
}) {
  const category = ACTIVITY_CATEGORIES.find((c) => c.id === activity.category);
  return (
    <Link href={`/activities/${activity.slug}`} className="group block min-w-0">
      <span className="relative block overflow-hidden rounded-[var(--radius-card)] bg-shell">
        <Media
          src={activity.image ?? activityShots[activity.slug]}
          alt={activity.heroAlt}
          seed={`/activities/${activity.slug}`}
          region="assam"
          aspect="1/1"
          priority={priority}
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          imageClassName="transition-transform duration-[var(--dur-image)] ease-brand motion-safe:group-hover:scale-[1.04]"
        />
        {category ? (
          <span className="u-glass u-label absolute top-2.5 left-2.5 max-w-[calc(100%-1.25rem)] truncate rounded-full px-3 py-1.5 text-ink sm:top-3 sm:left-3">
            {category.label}
          </span>
        ) : null}
      </span>

      <span className="u-label mt-3 block truncate text-ink-faint sm:mt-4">
        {activity.durationLabel}
        <span className="max-sm:hidden">
          {" "}
          · {distanceLabel(activity.distanceKm)}
        </span>
      </span>
      <span className="mt-1.5 block text-16 leading-snug group-hover:underline sm:text-18">
        {activity.name}
      </span>
      <span className="mt-1 line-clamp-2 text-14 text-ink-soft max-sm:hidden">
        {activity.strapline}
      </span>
      <span className="mt-2 block text-14 sm:mt-3 sm:text-16">
        <span className="u-num font-medium">
          <Price rupees={activity.fromPrice} />
        </span>{" "}
        <span className="text-ink-soft">a person</span>
      </span>
    </Link>
  );
}
