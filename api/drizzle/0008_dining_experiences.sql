-- The dinner section was a TypeScript file the office could not reach.
--
-- `src/config/dining.ts` held four evenings as source code: to change the
-- copy, the place or the photograph somebody had to edit the repository and
-- deploy. Every other kind of content on this site moved to Postgres so the
-- dashboard could edit it; this one was left behind.
--
-- `from_price` is nullable, and the import leaves it null on purpose. The
-- four figures in that file were invented and its own comment said so --
-- "the per-person figures are invented and a price is a promise". A null
-- renders no price at all, so the office can set real ones from the
-- dashboard without an imaginary number being live in the meantime.
--
-- Not called `where`: that is a reserved word in SQL and every query naming
-- it would need quoting forever.
CREATE TABLE IF NOT EXISTS "dining_experiences" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "slug" text NOT NULL,
  "kind" text NOT NULL,
  "name" text NOT NULL,
  "blurb" text NOT NULL,
  "location" text NOT NULL,
  "from_price" integer,
  "image" text,
  "hero_alt" text DEFAULT '' NOT NULL,
  "status" "publish_state" DEFAULT 'published' NOT NULL,
  "sort_order" integer DEFAULT 0 NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "dining_experiences_slug_unique" UNIQUE("slug"),
  CONSTRAINT "dining_from_price_sane" CHECK ("from_price" IS NULL OR "from_price" > 0)
);

CREATE INDEX IF NOT EXISTS "dining_status_idx" ON "dining_experiences" ("status", "sort_order");

-- Same trigger every other table uses, so `updated_at` is not something a
-- writer has to remember.
DROP TRIGGER IF EXISTS set_updated_at ON "dining_experiences";
CREATE TRIGGER set_updated_at
  BEFORE UPDATE ON "dining_experiences"
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
