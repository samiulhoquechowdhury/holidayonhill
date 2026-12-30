-- A bike taken off the road: in for service, being repaired, or kept back.
--
-- A window like a rental, counted against `units_total` the same way, so
-- every availability answer takes it into account without a second rule.
-- `ends_at` NULL means until further notice. Written by hand: the snapshots
-- stop at 0004, so `drizzle-kit generate` would re-diff tables that exist.

DO $$ BEGIN
  CREATE TYPE "rental_hold_reason" AS ENUM ('service', 'repair', 'reserved', 'other');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "rental_holds" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "bike_id" uuid NOT NULL REFERENCES "rental_bikes"("id") ON DELETE CASCADE,
  "units" integer DEFAULT 1 NOT NULL,
  "reason" "rental_hold_reason" DEFAULT 'service' NOT NULL,
  "note" text,
  "starts_at" timestamp with time zone DEFAULT now() NOT NULL,
  "ends_at" timestamp with time zone,
  "created_by" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "rental_holds_units_positive" CHECK ("units" > 0),
  CONSTRAINT "rental_holds_window_ordered" CHECK ("ends_at" IS NULL OR "ends_at" > "starts_at")
);

CREATE INDEX IF NOT EXISTS "rental_holds_bike_window_idx"
  ON "rental_holds" ("bike_id", "starts_at", "ends_at");
