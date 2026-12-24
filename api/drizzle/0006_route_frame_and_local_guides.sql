-- Two tables that could not hold what they were for.
--
-- `routes` stored its legs but not its frame. An itinerary is arrival, then
-- the chosen legs, then departure, so without `arrive` and `depart` a route
-- read from the database cannot be built into anything. `min_days` went the
-- same way. Meanwhile `max_days` was stored and is derived -- legs + 2 -- so
-- it would have gone stale the first time an admin added a leg, capping a
-- trip one day short of the route it had just gained.
--
-- `local_guides` had `intro` and `places`, which matched nothing: a guide is
-- a city with cafés and dinners, rendered under two headings. The importer
-- read fields the dump never wrote, so all three rows arrived empty and the
-- guides were silently lost. Nothing read them yet, so there is nothing to
-- preserve -- re-seeding fills them.

-- Written to be re-runnable. These three migrations were applied by hand and
-- never entered the journal, so a fresh database would have skipped them
-- entirely while this one already has them. Adding them to the journal is
-- what fixes that, and `IF [NOT] EXISTS` is what lets both databases reach
-- the same place from where they each are.
ALTER TABLE "routes" ADD COLUMN IF NOT EXISTS "arrive" text NOT NULL DEFAULT '';
ALTER TABLE "routes" ADD COLUMN IF NOT EXISTS "depart" text NOT NULL DEFAULT '';
ALTER TABLE "routes" ADD COLUMN IF NOT EXISTS "min_days" integer NOT NULL DEFAULT 1;
ALTER TABLE "routes" ALTER COLUMN "arrive" DROP DEFAULT;
ALTER TABLE "routes" ALTER COLUMN "depart" DROP DEFAULT;
ALTER TABLE "routes" ALTER COLUMN "min_days" DROP DEFAULT;
ALTER TABLE "routes" DROP COLUMN IF EXISTS "max_days";

ALTER TABLE "local_guides" DROP COLUMN IF EXISTS "intro";
ALTER TABLE "local_guides" DROP COLUMN IF EXISTS "places";
ALTER TABLE "local_guides" ADD COLUMN IF NOT EXISTS "city" text NOT NULL DEFAULT '';
ALTER TABLE "local_guides" ALTER COLUMN "city" DROP DEFAULT;
ALTER TABLE "local_guides" ADD COLUMN IF NOT EXISTS "cafes" jsonb DEFAULT '[]'::jsonb NOT NULL;
ALTER TABLE "local_guides" ADD COLUMN IF NOT EXISTS "dinners" jsonb DEFAULT '[]'::jsonb NOT NULL;

-- And the route's own note: one line on what the state's road network is good
-- for, shown on the destination card above the day count.
ALTER TABLE "routes" ADD COLUMN IF NOT EXISTS "note" text DEFAULT '' NOT NULL;
