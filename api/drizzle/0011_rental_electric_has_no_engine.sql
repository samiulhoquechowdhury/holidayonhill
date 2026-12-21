-- An electric two-wheeler has no engine displacement.
--
-- `engine_cc` was NOT NULL with a `> 0` CHECK, which is right for everything
-- that burns petrol and wrong for the one category that does not. Seeding the
-- fleet hit it immediately: an Ola S1 Pro has no cc, and the only ways to
-- satisfy the old constraint were to write 0 -- which the CHECK refused -- or
-- to invent a number, which is worse than refusing.
--
-- So the column becomes nullable, and the pair is constrained instead:
-- electric means no displacement, petrol means there is one. That turns "what
-- do I put in the cc box for a scooter with a battery?" from a judgement call
-- into a field the form leaves out.
--
-- `mileage_kmpl` was already nullable for the same reason -- km/l means
-- nothing on a charge -- so this makes the two consistent rather than
-- introducing a new idea.

ALTER TABLE "rental_bikes" ALTER COLUMN "engine_cc" DROP NOT NULL;

ALTER TABLE "rental_bikes" DROP CONSTRAINT IF EXISTS "rental_bikes_engine_positive";

ALTER TABLE "rental_bikes" ADD CONSTRAINT "rental_bikes_engine_positive"
  CHECK ("engine_cc" IS NULL OR "engine_cc" > 0);

-- Stated as an equivalence rather than two one-way rules, so neither half can
-- be satisfied by accident: a petrol bike must have a displacement and an
-- electric one must not.
ALTER TABLE "rental_bikes" ADD CONSTRAINT "rental_bikes_engine_matches_fuel"
  CHECK (("fuel" = 'electric') = ("engine_cc" IS NULL));
