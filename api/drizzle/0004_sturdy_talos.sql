ALTER TABLE "homestays" ADD COLUMN "bookable" boolean DEFAULT false NOT NULL;--> statement-breakpoint
CREATE INDEX "homestays_bookable_idx" ON "homestays" USING btree ("bookable");