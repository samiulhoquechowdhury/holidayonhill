-- Cafés carry a gallery, not a single hero.
--
-- The table shipped with one `image` column, which could not hold the four
-- photographs each café on the Guwahati list actually has. The public page
-- renders all of them, so without this column moving cafés off the
-- TypeScript content file would have silently dropped three pictures each.

-- Written to be re-runnable. These three migrations were applied by hand and
-- never entered the journal, so a fresh database would have skipped them
-- entirely while this one already has them. Adding them to the journal is
-- what fixes that, and `IF [NOT] EXISTS` is what lets both databases reach
-- the same place from where they each are.
ALTER TABLE "cafes" ADD COLUMN IF NOT EXISTS "images" text[] DEFAULT '{}'::text[] NOT NULL;
