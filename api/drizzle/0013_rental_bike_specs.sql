-- Extra specification rows for a bike, one "Label: value" per entry.
ALTER TABLE "rental_bikes" ADD COLUMN "specs" text[] DEFAULT '{}'::text[] NOT NULL;
