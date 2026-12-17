-- Campsites.
--
-- A new content type rather than a flag on `homestays`: a campsite has no
-- rooms, no host living in it and no bed to count, and half the columns that
-- make a homestay useful (bedrooms, max guests, the house rules) say nothing
-- about a field with permission to pitch on it. What it has instead is
-- ground, altitude, how far you carry your kit and what is not there.
--
-- `from_price` is nullable for the same reason it is on `homestays`: absent
-- means "ask us", and it must never be defaulted to a number to satisfy a
-- form. The seeded rows arrive with no price at all, because we have not
-- been quoted one.
--
-- There is no `requires_ilp` column on purpose. Whether a permit is needed
-- is a fact about the state, and `destinations.requires_ilp` already holds
-- it; a copy per campsite is a second source that drifts the first time one
-- of them is edited and the other is not.
--
-- `facilities` is deliberately a list of what IS there and is allowed to be
-- empty. An empty list renders as "nothing — bring everything", which is the
-- honest description of most of these and is the thing somebody needs to
-- know before they set off.
CREATE TABLE IF NOT EXISTS "campsites" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "slug" text NOT NULL,
  "name" text NOT NULL,
  "strapline" text NOT NULL,

  "state" "state_slug" NOT NULL,
  "locality" text NOT NULL,
  -- Where you leave the vehicle. Often not the same place at all.
  "nearest_town" text DEFAULT '' NOT NULL,

  -- Riverbank, ridge, forest clearing, meadow, lakeside.
  "ground" text NOT NULL,
  "altitude" integer,
  -- "Forty minutes on foot from the road head, uphill."
  "access" text DEFAULT '' NOT NULL,

  "intro" text DEFAULT '' NOT NULL,
  "facilities" text[] DEFAULT '{}'::text[] NOT NULL,
  -- What is NOT there. Said outright rather than left to be discovered.
  "bring" text[] DEFAULT '{}'::text[] NOT NULL,
  "best_months" text[] DEFAULT '{}'::text[] NOT NULL,

  -- How many tents the ground actually takes.
  "max_tents" integer,
  "from_price" integer,

  "image" text,
  "images" text[] DEFAULT '{}'::text[] NOT NULL,
  "hero_alt" text DEFAULT '' NOT NULL,

  "status" "publish_state" DEFAULT 'draft' NOT NULL,
  "sort_order" integer DEFAULT 0 NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,

  CONSTRAINT "campsites_slug_unique" UNIQUE("slug"),
  CONSTRAINT "campsites_price_sane" CHECK ("from_price" IS NULL OR "from_price" > 0),
  CONSTRAINT "campsites_tents_sane" CHECK ("max_tents" IS NULL OR "max_tents" > 0)
);

CREATE INDEX IF NOT EXISTS "campsites_status_idx" ON "campsites" ("status", "sort_order");
CREATE INDEX IF NOT EXISTS "campsites_state_idx" ON "campsites" ("state");

DROP TRIGGER IF EXISTS set_updated_at ON "campsites";
CREATE TRIGGER set_updated_at
  BEFORE UPDATE ON "campsites"
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
