-- The amenities table held only the heading.
--
-- `STAY_AMENITIES` is a heading, five bullet points and a paragraph under
-- them, per class of room. Only `label` had a column, so the import kept the
-- heading and dropped the substance -- six rows that each said "What this
-- room comes with" and then nothing.

-- Written to be re-runnable. These three migrations were applied by hand and
-- never entered the journal, so a fresh database would have skipped them
-- entirely while this one already has them. Adding them to the journal is
-- what fixes that, and `IF [NOT] EXISTS` is what lets both databases reach
-- the same place from where they each are.
ALTER TABLE "amenities" ADD COLUMN IF NOT EXISTS "items" text[] DEFAULT '{}'::text[] NOT NULL;
ALTER TABLE "amenities" ADD COLUMN IF NOT EXISTS "note" text DEFAULT '' NOT NULL;
