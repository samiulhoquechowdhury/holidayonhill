import { db, pool } from "./client";
import { FLEET } from "./fleet-data";
import { rentalBikes } from "./schema/rentals";

/**
 * Put the BeepDrive fleet into the database.
 *
 * ## Why this is its own script and not part of `seed.ts`
 *
 * `seed.ts` imports `seed/content.json`, a 600 KB dump of the Holiday on Hill
 * catalogue, and it refuses to touch child rows once bookings exist. The
 * fleet has none of those problems and a different lifecycle: it is the first
 * nine machines BeepDrive hires out, and it needs to reach production once,
 * before the site has anything to sell. Folding it into the big importer
 * would mean re-running the whole catalogue import to add a scooter.
 *
 * ## Idempotent, keyed on the slug
 *
 * Every row is an upsert. Running it twice changes nothing; running it after
 * the office has edited a price in the admin **would put the seeded price
 * back**, which is why `status` and `sortOrder` are included in the update —
 * the alternative is a half-seeded row whose price came from here and whose
 * visibility came from somewhere else, which is harder to reason about than
 * "this script restores the fleet to the shipped definition".
 *
 * It never deletes. A bike the office has added by hand is left alone, and a
 * bike taken out of this file stays in the database — removing a machine from
 * the fleet is a decision for the admin, where the rentals that reference it
 * are visible.
 *
 * ## Running it against production
 *
 * Not with `railway run`. That injects the api service's variables but runs
 * the process on your machine, and its `DATABASE_URL` is
 * `postgres.railway.internal` — a name that only resolves inside Railway's
 * private network, so it fails with ENOTFOUND. Either:
 *
 *   - open a shell on the api service from the Railway dashboard and run
 *     `pnpm db:seed:fleet` there, where the private hostname resolves; or
 *   - take `DATABASE_PUBLIC_URL` from the Postgres service's variables and
 *     run it locally with that as `DATABASE_URL`, over the public TCP proxy.
 *
 * Locally, the development database needs neither:
 *
 *     DATABASE_URL=… pnpm db:seed:fleet
 */
async function main() {
  for (const bike of FLEET) {
    await db
      .insert(rentalBikes)
      .values(bike)
      .onConflictDoUpdate({ target: rentalBikes.slug, set: bike });
    console.log(`  · ${bike.slug} — ₹${bike.pricePerDay}/day`);
  }

  console.log(`[fleet] ${FLEET.length} machine(s) in place.`);
}

main()
  .then(() => pool.end())
  .catch((error) => {
    console.error("[fleet] failed:", error);
    return pool.end().then(() => process.exit(1));
  });
