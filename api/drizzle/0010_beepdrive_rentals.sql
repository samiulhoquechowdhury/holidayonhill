-- BeepDrive: the self-drive two-wheeler fleet, and what has been rented.
--
-- A second brand on a second domain, sharing this database, this API and the
-- one office. Two tables rather than columns on the existing ones, for the
-- reasons written up in `src/db/schema/rentals.ts`: a rental has no
-- itinerary, no party and no departure, and `vehicles` is the tour planner's
-- table of chauffeured cars with a per-day surcharge, which is a different
-- thing from a price.
--
-- Written by hand rather than generated. `drizzle-kit generate` cannot run
-- non-interactively here: the stored snapshot predates the `local_guides`
-- rename, so it stops to ask whether `city` was created or renamed. That
-- drift is unrelated to this change and resolving it by answering a prompt
-- would rewrite a snapshot for a migration that already ran. The database
-- and the schema agree about `local_guides`; only the snapshot does not.

-- The categories a customer shops by, not a displacement bracket.
DO $$ BEGIN
  CREATE TYPE "rental_category" AS ENUM (
    'scooter', 'commuter', 'cruiser', 'adventure', 'performance', 'electric'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "rental_transmission" AS ENUM ('gear', 'automatic');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "rental_fuel" AS ENUM ('petrol', 'electric');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Not `booking_status`. A rental has two states a trip booking does not --
-- the machine is out, and the machine is back -- and those are the two the
-- office works from. Sharing the enum would have meant reading 'completed'
-- as both "paid for" and "returned".
DO $$ BEGIN
  CREATE TYPE "rental_status" AS ENUM (
    'pending-payment', 'confirmed', 'out', 'returned', 'cancelled'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "rental_bikes" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "slug" text NOT NULL,
  "name" text NOT NULL,
  "strapline" text NOT NULL,
  "category" "rental_category" NOT NULL,

  "engine_cc" integer NOT NULL,
  "transmission" "rental_transmission" DEFAULT 'gear' NOT NULL,
  "fuel" "rental_fuel" DEFAULT 'petrol' NOT NULL,
  -- Null for an electric, where km/l means nothing.
  "mileage_kmpl" integer,
  "seats" integer DEFAULT 2 NOT NULL,

  -- Whole rupees, as every other price in this database. Paise do not appear
  -- in Indian rental pricing and a float would reintroduce rounding.
  "price_per_day" integer NOT NULL,
  -- Null where the model is day-rate only.
  "price_per_hour" integer,
  "price_per_week" integer,
  "price_per_month" integer,
  "deposit" integer NOT NULL,

  -- Null means genuinely unlimited, which is a real offer and has to be
  -- distinguishable from "nobody filled this in". Constrained in a pair with
  -- the excess charge below.
  "km_per_day_included" integer,
  "excess_km_charge" integer,

  "minimum_age" integer DEFAULT 18 NOT NULL,
  "experience_note" text,
  "helmets_included" integer DEFAULT 2 NOT NULL,
  "features" text[] DEFAULT '{}'::text[] NOT NULL,

  -- How many of this model exist. Availability is computed against the
  -- rentals that overlap a window rather than stored as a count two
  -- simultaneous bookings could both decrement.
  "units_total" integer DEFAULT 1 NOT NULL,

  "hero_alt" text NOT NULL,
  "image" text,
  "gallery" text[] DEFAULT '{}'::text[] NOT NULL,

  "featured" boolean DEFAULT false NOT NULL,
  "status" "publish_state" DEFAULT 'draft' NOT NULL,
  "sort_order" integer DEFAULT 0 NOT NULL,

  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,

  CONSTRAINT "rental_bikes_slug_unique" UNIQUE ("slug"),
  CONSTRAINT "rental_bikes_engine_positive" CHECK ("engine_cc" > 0),
  CONSTRAINT "rental_bikes_seats_positive" CHECK ("seats" > 0),
  CONSTRAINT "rental_bikes_units_positive" CHECK ("units_total" > 0),
  CONSTRAINT "rental_bikes_day_price_positive" CHECK ("price_per_day" > 0),
  CONSTRAINT "rental_bikes_deposit_nonneg" CHECK ("deposit" >= 0),
  CONSTRAINT "rental_bikes_helmets_nonneg" CHECK ("helmets_included" >= 0),
  CONSTRAINT "rental_bikes_age_sane"
    CHECK ("minimum_age" >= 16 AND "minimum_age" <= 99),
  -- An allowance with no excess charge is a promise with no consequence; an
  -- excess charge with no allowance is a charge against nothing.
  CONSTRAINT "rental_bikes_km_pair"
    CHECK (("km_per_day_included" IS NULL) = ("excess_km_charge" IS NULL))
);

CREATE INDEX IF NOT EXISTS "rental_bikes_status_idx"
  ON "rental_bikes" ("status", "sort_order");
CREATE INDEX IF NOT EXISTS "rental_bikes_category_idx"
  ON "rental_bikes" ("category", "price_per_day");
CREATE INDEX IF NOT EXISTS "rental_bikes_price_idx"
  ON "rental_bikes" ("price_per_day");

CREATE TABLE IF NOT EXISTS "rentals" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  -- Its own prefix and its own series: "BD-7K2M4Q".
  "reference" text NOT NULL,
  "user_id" uuid,
  "bike_id" uuid NOT NULL,

  -- The name as it was when booked. A rental is a contract, and re-reading
  -- the name off the fleet table would rewrite history on the next edit.
  "bike_name" text NOT NULL,

  -- Timestamps, not dates: a bike goes out at 9am and comes back at 6pm two
  -- days later, and a date-only window cannot say whether two rentals of the
  -- same machine overlap.
  "starts_at" timestamp with time zone NOT NULL,
  "ends_at" timestamp with time zone NOT NULL,
  "days" integer NOT NULL,

  "pickup_location" text NOT NULL,
  -- Null means it comes back where it went out.
  "drop_location" text,

  "total" integer NOT NULL,
  "deposit" integer NOT NULL,
  "amount_paid" integer DEFAULT 0 NOT NULL,

  "rider_name" text NOT NULL,
  "rider_email" text NOT NULL,
  "rider_phone" text NOT NULL,
  "licence_number" text,
  "rider_notes" text,

  "status" "rental_status" DEFAULT 'pending-payment' NOT NULL,
  "collected_at" timestamp with time zone,
  "returned_at" timestamp with time zone,
  "staff_notes" text,

  "booked_at" timestamp with time zone DEFAULT now() NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,

  CONSTRAINT "rentals_reference_unique" UNIQUE ("reference"),
  CONSTRAINT "rentals_window_ordered" CHECK ("ends_at" > "starts_at"),
  CONSTRAINT "rentals_days_positive" CHECK ("days" > 0),
  CONSTRAINT "rentals_total_nonneg" CHECK ("total" >= 0),
  CONSTRAINT "rentals_deposit_nonneg" CHECK ("deposit" >= 0),
  -- Overpayment is a refund somebody has to make, not a state worth storing
  -- quietly. The deposit is in the ceiling because it is taken alongside.
  CONSTRAINT "rentals_paid_within_total"
    CHECK ("amount_paid" >= 0 AND "amount_paid" <= "total" + "deposit"),
  CONSTRAINT "rentals_returned_after_collected"
    CHECK ("returned_at" IS NULL OR "collected_at" IS NULL
           OR "returned_at" >= "collected_at")
);

DO $$ BEGIN
  ALTER TABLE "rentals" ADD CONSTRAINT "rentals_user_id_users_id_fk"
    FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- `restrict`, so a bike with rentals against it cannot be deleted out from
-- under them. The admin surfaces that as "3 rentals reference this" rather
-- than letting the constraint raise.
DO $$ BEGIN
  ALTER TABLE "rentals" ADD CONSTRAINT "rentals_bike_id_rental_bikes_id_fk"
    FOREIGN KEY ("bike_id") REFERENCES "rental_bikes"("id") ON DELETE RESTRICT;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE UNIQUE INDEX IF NOT EXISTS "rentals_reference_idx"
  ON "rentals" ("reference");
CREATE INDEX IF NOT EXISTS "rentals_status_idx"
  ON "rentals" ("status", "starts_at");
-- The query behind availability: this bike, overlapping this window.
CREATE INDEX IF NOT EXISTS "rentals_bike_window_idx"
  ON "rentals" ("bike_id", "starts_at", "ends_at");
CREATE INDEX IF NOT EXISTS "rentals_booked_idx" ON "rentals" ("booked_at");
