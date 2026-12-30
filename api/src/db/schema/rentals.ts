import {
  pgTable,
  text,
  integer,
  boolean,
  timestamp,
  uuid,
  index,
  check,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import {
  publishState,
  rentalCategory,
  rentalFuel,
  rentalTransmission,
  rentalStatus,
  rentalHoldReason,
} from "./enums";
import { users } from "./auth";

/**
 * BeepDrive: the self-drive two-wheeler fleet, and what has been rented.
 *
 * ## Why this is its own pair of tables and not an extension of the others
 *
 * It is a different business on a different domain. A rental is not a
 * booking in the sense `bookings` means: there is no itinerary, no party, no
 * departure to take a seat from, and no nights — there is one machine, out
 * from one moment and back at another, with a deposit held against it. Fitting
 * that into `bookings` would mean six more nullable columns on a table that
 * already carries one FK per catalogue, and a `travellers` count that means
 * nothing for a motorcycle.
 *
 * `vehicles` is also not the place. That table is the tour planner's: a
 * chauffeured car with a seat count and a per-day surcharge over the cheapest
 * vehicle that fits the party. A rental bike has a price, not a surcharge,
 * and nobody sits in the back of it.
 *
 * ## What they share
 *
 * The office. Both tables are managed from the same admin, by the same staff
 * accounts, with the same audit log and the same permissions — which is the
 * whole reason they are in this database and behind this API rather than in a
 * second service with a second set of credentials to keep in step.
 */

/* ======================================================================= */
/* The fleet                                                              */
/* ======================================================================= */

export const rentalBikes = pgTable(
  "rental_bikes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull().unique(),

    /** As the manufacturer writes it: "Royal Enfield Classic 350". */
    name: text("name").notNull(),
    /** One line under the name on the card. */
    strapline: text("strapline").notNull(),
    category: rentalCategory("category").notNull(),

    /* --- The machine ------------------------------------------------- */

    /**
     * Engine size in cc. A scooter is ~110, a Himalayan 450.
     *
     * Null for an electric, and *only* for an electric — the two are
     * constrained as an equivalence below. The alternative was writing 0,
     * which reads as a real measurement of nothing.
     */
    engineCc: integer("engine_cc"),
    transmission: rentalTransmission("transmission").notNull().default("gear"),
    fuel: rentalFuel("fuel").notNull().default("petrol"),
    /** Manufacturer's figure, in km per litre. Null for an electric. */
    mileageKmpl: integer("mileage_kmpl"),
    /** Riders including the pillion. Two for almost everything. */
    seats: integer("seats").notNull().default(2),

    /* --- What it costs ------------------------------------------------ */

    /*
     * Money is in whole rupees as `integer`, matching every other price in
     * this database. Paise do not appear in Indian rental pricing and a
     * float would reintroduce the rounding this project has avoided
     * everywhere else.
     */
    pricePerDay: integer("price_per_day").notNull(),
    /** For a half-day hire. Null where the model is day-rate only. */
    pricePerHour: integer("price_per_hour"),
    /** A week and a month usually carry a discount; null means no such rate. */
    pricePerWeek: integer("price_per_week"),
    pricePerMonth: integer("price_per_month"),
    /** Refundable, held against damage and fines. */
    deposit: integer("deposit").notNull(),

    /**
     * Kilometres included per day. Null means genuinely unlimited — which is
     * a real offer and must be distinguishable from "nobody filled this in",
     * so the excess charge is nullable alongside it and the two are
     * constrained together below.
     */
    kmPerDayIncluded: integer("km_per_day_included"),
    /** Charged per kilometre over the allowance. */
    excessKmCharge: integer("excess_km_charge"),

    /* --- Riding it ---------------------------------------------------- */

    /** Smallest licence age the insurer accepts for this class. */
    minimumAge: integer("minimum_age").notNull().default(18),
    /** A 500cc cruiser is not a first bike. Shown as a warning on the page. */
    experienceNote: text("experience_note"),
    /** Two helmets with a bike, one with a scooter — stated per model. */
    helmetsIncluded: integer("helmets_included").notNull().default(2),

    features: text("features")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),

    /**
     * Extra specification rows, one per line as "Label: value" — "Top speed:
     * 110 km/h", "Fuel tank: 13 litres". Shown under the fixed facts above
     * in "The machine", in the order written. Free text so the office can
     * add whatever a rider asks about without a schema change.
     */
    specs: text("specs")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),

    /* --- Availability -------------------------------------------------- */

    /**
     * How many of this model the business owns.
     *
     * Availability is computed from this against the rentals that overlap a
     * requested window, rather than stored as a count that two simultaneous
     * bookings could both decrement. See `countAvailable` in the route.
     */
    unitsTotal: integer("units_total").notNull().default(1),

    heroAlt: text("hero_alt").notNull(),
    image: text("image"),
    gallery: text("gallery")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),

    featured: boolean("featured").notNull().default(false),
    status: publishState("status").notNull().default("draft"),
    sortOrder: integer("sort_order").notNull().default(0),

    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("rental_bikes_status_idx").on(t.status, t.sortOrder),
    index("rental_bikes_category_idx").on(t.category, t.pricePerDay),
    index("rental_bikes_price_idx").on(t.pricePerDay),

    check(
      "rental_bikes_engine_positive",
      sql`${t.engineCc} is null or ${t.engineCc} > 0`,
    ),
    /* Petrol has a displacement; electric does not. Neither by accident. */
    check(
      "rental_bikes_engine_matches_fuel",
      sql`(${t.fuel} = 'electric') = (${t.engineCc} is null)`,
    ),
    check("rental_bikes_seats_positive", sql`${t.seats} > 0`),
    check("rental_bikes_units_positive", sql`${t.unitsTotal} > 0`),
    check("rental_bikes_day_price_positive", sql`${t.pricePerDay} > 0`),
    check("rental_bikes_deposit_nonneg", sql`${t.deposit} >= 0`),
    check("rental_bikes_helmets_nonneg", sql`${t.helmetsIncluded} >= 0`),
    check(
      "rental_bikes_age_sane",
      sql`${t.minimumAge} >= 16 and ${t.minimumAge} <= 99`,
    ),
    /*
     * An allowance with no excess charge is a promise with no consequence,
     * and an excess charge with no allowance is a charge against nothing.
     * Either both are set or neither is, and neither means unlimited.
     */
    check(
      "rental_bikes_km_pair",
      sql`(${t.kmPerDayIncluded} is null) = (${t.excessKmCharge} is null)`,
    ),
  ],
);

/* ======================================================================= */
/* Rentals                                                                */
/* ======================================================================= */

export const rentals = pgTable(
  "rentals",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    /** Read out on the phone: "BD-7K2M4Q". Its own prefix, its own series. */
    reference: text("reference").notNull().unique(),

    /** Set when a signed-in customer books; null for a guest. */
    userId: uuid("user_id").references(() => users.id, {
      onDelete: "set null",
    }),

    /*
     * `restrict`, so a bike with rentals against it cannot be deleted out
     * from under them. The admin surfaces this as "3 rentals reference this"
     * rather than letting the FK raise.
     */
    bikeId: uuid("bike_id")
      .notNull()
      .references(() => rentalBikes.id, { onDelete: "restrict" }),

    /**
     * The name and price as they were at the moment of booking.
     *
     * Denormalised deliberately: a rental is a contract, and re-reading the
     * price off the fleet table would silently rewrite history the next time
     * somebody edits a rate. The same reason `bookings` keeps its own
     * `title`.
     */
    bikeName: text("bike_name").notNull(),

    /* --- The window ---------------------------------------------------- */

    /*
     * Timestamps, not dates. A bike goes out at 9am and comes back at 6pm the
     * day after next; a date-only window cannot express that, and cannot tell
     * whether two rentals of the same machine overlap.
     */
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),

    /** Charged days, as quoted. Kept because the rate may be weekly. */
    days: integer("days").notNull(),

    /* --- Where ---------------------------------------------------------- */

    pickupLocation: text("pickup_location").notNull(),
    /** Null means it comes back where it went out. */
    dropLocation: text("drop_location"),

    /* --- Money ----------------------------------------------------------- */

    /** The hire itself, excluding the deposit. */
    total: integer("total").notNull(),
    /** What was quoted as refundable, at that day's rate. */
    deposit: integer("deposit").notNull(),
    amountPaid: integer("amount_paid").notNull().default(0),

    /* --- Who ------------------------------------------------------------- */

    riderName: text("rider_name").notNull(),
    riderEmail: text("rider_email").notNull(),
    riderPhone: text("rider_phone").notNull(),
    /** Licence number as given. Checked against the document on collection. */
    licenceNumber: text("licence_number"),
    riderNotes: text("rider_notes"),

    status: rentalStatus("status").notNull().default("pending-payment"),
    /** Filled by the office when the keys are handed over and returned. */
    collectedAt: timestamp("collected_at", { withTimezone: true }),
    returnedAt: timestamp("returned_at", { withTimezone: true }),
    staffNotes: text("staff_notes"),

    bookedAt: timestamp("booked_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("rentals_reference_idx").on(t.reference),
    index("rentals_status_idx").on(t.status, t.startsAt),
    /* The query behind availability: this bike, overlapping this window. */
    index("rentals_bike_window_idx").on(t.bikeId, t.startsAt, t.endsAt),
    index("rentals_booked_idx").on(t.bookedAt),

    check("rentals_window_ordered", sql`${t.endsAt} > ${t.startsAt}`),
    check("rentals_days_positive", sql`${t.days} > 0`),
    check("rentals_total_nonneg", sql`${t.total} >= 0`),
    check("rentals_deposit_nonneg", sql`${t.deposit} >= 0`),
    /*
     * Overpayment is a refund the office has to make, not a state worth
     * storing silently. The deposit is excluded from the comparison because
     * it is taken separately and returned.
     */
    check(
      "rentals_paid_within_total",
      sql`${t.amountPaid} >= 0 and ${t.amountPaid} <= ${t.total} + ${t.deposit}`,
    ),
    check(
      "rentals_returned_after_collected",
      sql`${t.returnedAt} is null or ${t.collectedAt} is null or ${t.returnedAt} >= ${t.collectedAt}`,
    ),
  ],
);

/* ======================================================================= */
/* Holds: a bike taken off the road                                       */
/* ======================================================================= */

/**
 * The office saying "not this one, not now".
 *
 * ## Why a hold and not an "available" switch on the bike
 *
 * A switch answers one question — is it available — and none of the ones the
 * office and the customer actually ask: since when, until when, and how many
 * of the three are in the workshop. A switch also cannot be trusted by the
 * availability rule: a bike flipped off on Monday and forgotten is off for a
 * month, and one flipped back on while still on the stand gets booked.
 *
 * A hold is a window, like a rental. It counts against `units_total` the same
 * way a rental does, so every availability answer — the fleet page, the
 * booking check, the "free from" date — takes it into account without a
 * second rule. Two of three Classics in for service is a hold of two units;
 * the third can still be hired.
 *
 * `ends_at` null means until further notice: the office does not yet know.
 * The site then says the bike is unavailable without inventing a date.
 *
 * Making a bike available again ends the hold now rather than deleting it,
 * so the history of what was off the road, and why, survives.
 */
export const rentalHolds = pgTable(
  "rental_holds",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    /* Cascade: a hold means nothing without its bike. */
    bikeId: uuid("bike_id")
      .notNull()
      .references(() => rentalBikes.id, { onDelete: "cascade" }),
    units: integer("units").notNull().default(1),
    reason: rentalHoldReason("reason").notNull().default("service"),
    /** For the office only. Never sent to the public site. */
    note: text("note"),
    startsAt: timestamp("starts_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    /** Null: until further notice. */
    endsAt: timestamp("ends_at", { withTimezone: true }),
    createdBy: uuid("created_by").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("rental_holds_bike_window_idx").on(t.bikeId, t.startsAt, t.endsAt),
    check("rental_holds_units_positive", sql`${t.units} > 0`),
    check(
      "rental_holds_window_ordered",
      sql`${t.endsAt} is null or ${t.endsAt} > ${t.startsAt}`,
    ),
  ],
);
