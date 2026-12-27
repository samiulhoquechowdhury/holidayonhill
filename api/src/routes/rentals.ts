import { Router } from "express";
import {
  and,
  asc,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  lt,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { z } from "zod";
import { db } from "../db/client";
import * as t from "../db/schema/index";
import { ApiError, asyncHandler, pagination, parseOr400 } from "../lib/http";
import { recordAudit } from "../lib/audit";
import { requireStaff } from "../middleware/session";

/**
 * BeepDrive rentals: taking one, and the office working them.
 *
 * ## Why the booking POST is open and everything else is not
 *
 * Somebody hiring a scooter for a day must not have to make an account
 * first — the same reason `intakeRouter` is open. So `POST /rentals` takes
 * a booking from anybody, and every read, edit and list is staff-only. The
 * split is per-route rather than per-router because they are the same
 * resource and splitting them across two files would put the availability
 * check in one and the booking that depends on it in another.
 *
 * ## Availability is computed, never stored
 *
 * `rental_bikes.units_total` says how many of a model exist. How many are
 * free for a window is a question about the rentals that overlap it, asked
 * at the moment of booking inside the same transaction that writes the new
 * row. A stored "units available" column would be a number two simultaneous
 * requests could both read as 1 and both decrement.
 *
 * The overlap test is the standard half-open one: two windows overlap when
 * each starts before the other ends. Using `<` and not `<=` on both sides is
 * deliberate — a bike returned at 6pm can go out again at 6pm, and treating
 * that as a clash would lose a hire a day.
 */
export const rentalsRouter: Router = Router();

/* ===================================================================== */
/* Shared pieces                                                         */
/* ===================================================================== */

/** The statuses that hold a bike. A cancelled rental frees it again. */
const HOLDING_STATUSES = ["pending-payment", "confirmed", "out"] as const;

/**
 * An ISO instant, which is what `<input type="datetime-local">` plus a
 * timezone produces. Parsed to a `Date` so the handler never does its own
 * string arithmetic on a timestamp.
 */
const instant = z
  .string()
  .datetime({ offset: true })
  .transform((value) => new Date(value));

const pickupLocation = z.string().trim().min(2).max(200);

const rentalCreate = z
  .object({
    bikeSlug: z.string().trim().min(1).max(120),
    startsAt: instant,
    endsAt: instant,

    pickupLocation,
    dropLocation: pickupLocation.nullable().optional(),

    riderName: z.string().trim().min(2).max(200),
    riderEmail: z.string().trim().email().max(320),
    riderPhone: z.string().trim().min(5).max(40),
    /*
     * Optional at booking and checked against the document on collection.
     * Requiring it here would stop somebody booking from a phone without
     * their licence to hand, which is most people.
     */
    licenceNumber: z.string().trim().min(4).max(40).nullable().optional(),
    riderNotes: z.string().trim().max(2000).nullable().optional(),
  })
  .strict()
  .superRefine((v, ctx) => {
    if (v.endsAt <= v.startsAt) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["endsAt"],
        message: "The return time has to be after the pickup time.",
      });
      return;
    }

    const hours = (v.endsAt.getTime() - v.startsAt.getTime()) / 3_600_000;
    if (hours < 4) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["endsAt"],
        message: "The shortest hire is four hours.",
      });
    }
    if (hours > 24 * 90) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["endsAt"],
        message:
          "For more than ninety days, talk to us about a long-term rate.",
      });
    }
  });

/**
 * Charged days from a window.
 *
 * Rounded up, because a bike out for 25 hours has been unavailable for two
 * days and the second day cannot be sold. The quote shown on the site uses
 * this same function so the figure on the booking page is the figure
 * charged — a quote computed one way in the browser and another on the
 * server is a dispute waiting to happen.
 */
export function chargedDays(startsAt: Date, endsAt: Date): number {
  const hours = (endsAt.getTime() - startsAt.getTime()) / 3_600_000;
  return Math.max(1, Math.ceil(hours / 24));
}

/**
 * What a window costs on a given bike.
 *
 * ## Why this is a small dynamic program and not three if-statements
 *
 * It was three if-statements first, and two of the tests below caught what
 * that gets wrong.
 *
 * The first: a 38-day hire is a month, a week and a day. Checking the monthly
 * rate and the weekly rate *separately against the day rate* can never
 * combine them, so it quoted a month plus eight days at the day rate and
 * overcharged by a week's discount.
 *
 * The second is worse. With a month at ₹20,000 and a week at ₹6,000, four
 * weeks and a day came to ₹25,000 while a full month came to ₹20,000 — so a
 * 25-day hire cost more than a 30-day one, and the customer's move is to book
 * five days they do not want. A quote that rewards asking for more than you
 * need is a quote somebody will eventually notice and not in a good way.
 *
 * So: the cheapest way to cover `d` days is the cheapest of covering `d - 1`
 * and adding a day, covering `d - 7` and adding a week, or covering `d - 30`
 * and adding a month. Built up from one day, that considers every combination
 * of blocks, including a month and a week together.
 *
 * Then the suffix pass, which is the fix for the second problem: the price of
 * `d` days is capped at the price of any longer hire within a month of it.
 * **Nobody is ever charged more for less time.** The horizon is 30 extra days
 * because no block is longer than that, so a cheaper arrangement further out
 * cannot exist without a cheaper one inside it.
 *
 * The window is capped at 90 days by the booking schema, so the table is at
 * most 120 entries and the cost of all this is a loop nobody will measure.
 */
export function quote(
  bike: {
    pricePerDay: number;
    pricePerWeek: number | null;
    pricePerMonth: number | null;
  },
  days: number,
): number {
  /* Look as far as a month past the hire, for the cap below. */
  const horizon = days + 30;

  /* `cost[d]` is the cheapest way to cover exactly d days. */
  const cost: number[] = new Array(horizon + 1).fill(Number.POSITIVE_INFINITY);
  cost[0] = 0;

  for (let d = 1; d <= horizon; d += 1) {
    let best = cost[d - 1]! + bike.pricePerDay;

    if (bike.pricePerWeek !== null) {
      /*
       * `Math.max(0, d - 7)`, not `d - 7`: a four-day hire may still be
       * cheaper taken as a week, and clamping at zero is what lets a block
       * cover more days than were asked for. Without it a weekly rate below
       * four day-rates would be unreachable for a short hire.
       */
      best = Math.min(best, cost[Math.max(0, d - 7)]! + bike.pricePerWeek);
    }
    if (bike.pricePerMonth !== null) {
      best = Math.min(best, cost[Math.max(0, d - 30)]! + bike.pricePerMonth);
    }

    cost[d] = best;
  }

  /* Never more than a longer hire would have cost. */
  let cheapest = cost[days]!;
  for (let d = days; d <= horizon; d += 1) {
    cheapest = Math.min(cheapest, cost[d]!);
  }

  return cheapest;
}

/* ===================================================================== */
/* What holds a bike: rentals, and the office's holds                    */
/* ===================================================================== */

type Runner = typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0];

/**
 * Something occupying units of a bike for a window.
 *
 * `endsAt` null is open-ended: a hold "until further notice", or a rental
 * still out after its return time. An overdue bike is not back, and
 * promising it to the next person because the clock says it should be is
 * how two riders turn up for one machine.
 */
export type Blocker = {
  bikeId: string;
  kind: "rental" | "hold";
  units: number;
  startsAt: Date;
  endsAt: Date | null;
  /** For a hold, why. A rental is just "booked". */
  reason: "booked" | "service" | "repair" | "reserved" | "other";
};

/** Units of each bike taken during `[start, end)`, by rentals and holds. */
async function blockedUnitsByBike(
  runner: Runner,
  bikeIds: string[],
  start: Date,
  end: Date,
): Promise<Map<string, number>> {
  const byBike = new Map<string, number>();
  if (bikeIds.length === 0) return byBike;

  const [rented, held] = await Promise.all([
    runner
      .select({ bikeId: t.rentals.bikeId, n: sql<number>`count(*)::int` })
      .from(t.rentals)
      .where(
        and(
          inArray(t.rentals.bikeId, bikeIds),
          inArray(t.rentals.status, [...HOLDING_STATUSES]),
          lt(t.rentals.startsAt, end),
          /* Overlapping, or out and overdue: not back is not free. */
          sql`(${t.rentals.endsAt} > ${start} or (${t.rentals.status} = 'out' and ${t.rentals.endsAt} < now()))`,
        ),
      )
      .groupBy(t.rentals.bikeId),
    runner
      .select({
        bikeId: t.rentalHolds.bikeId,
        n: sql<number>`coalesce(sum(${t.rentalHolds.units}), 0)::int`,
      })
      .from(t.rentalHolds)
      .where(
        and(
          inArray(t.rentalHolds.bikeId, bikeIds),
          lt(t.rentalHolds.startsAt, end),
          sql`(${t.rentalHolds.endsAt} is null or ${t.rentalHolds.endsAt} > ${start})`,
        ),
      )
      .groupBy(t.rentalHolds.bikeId),
  ]);

  for (const row of [...rented, ...held]) {
    byBike.set(row.bikeId, (byBike.get(row.bikeId) ?? 0) + row.n);
  }
  return byBike;
}

/** Every rental and hold on these bikes that is not over by `from`. */
async function loadBlockers(
  runner: Runner,
  bikeIds: string[],
  from: Date,
): Promise<Blocker[]> {
  if (bikeIds.length === 0) return [];
  const now = Date.now();

  const [rented, held] = await Promise.all([
    runner
      .select({
        bikeId: t.rentals.bikeId,
        startsAt: t.rentals.startsAt,
        endsAt: t.rentals.endsAt,
        status: t.rentals.status,
      })
      .from(t.rentals)
      .where(
        and(
          inArray(t.rentals.bikeId, bikeIds),
          inArray(t.rentals.status, [...HOLDING_STATUSES]),
          sql`(${t.rentals.endsAt} > ${from} or (${t.rentals.status} = 'out' and ${t.rentals.endsAt} < now()))`,
        ),
      ),
    runner
      .select({
        bikeId: t.rentalHolds.bikeId,
        units: t.rentalHolds.units,
        reason: t.rentalHolds.reason,
        startsAt: t.rentalHolds.startsAt,
        endsAt: t.rentalHolds.endsAt,
      })
      .from(t.rentalHolds)
      .where(
        and(
          inArray(t.rentalHolds.bikeId, bikeIds),
          sql`(${t.rentalHolds.endsAt} is null or ${t.rentalHolds.endsAt} > ${from})`,
        ),
      ),
  ]);

  return [
    ...rented.map((r): Blocker => ({
      bikeId: r.bikeId,
      kind: "rental",
      units: 1,
      startsAt: r.startsAt,
      endsAt: r.status === "out" && r.endsAt.getTime() < now ? null : r.endsAt,
      reason: "booked",
    })),
    ...held.map((h): Blocker => ({
      bikeId: h.bikeId,
      kind: "hold",
      units: h.units,
      startsAt: h.startsAt,
      endsAt: h.endsAt,
      reason: h.reason,
    })),
  ];
}

/** Units taken during `[start, end)` by these blockers. Half-open, as above. */
export function unitsBlocked(
  blockers: Blocker[],
  start: Date,
  end: Date,
): number {
  let n = 0;
  for (const b of blockers) {
    const overlaps =
      b.startsAt < end && (b.endsAt === null || b.endsAt > start);
    if (overlaps) n += b.units;
  }
  return n;
}

/**
 * The earliest moment from `from` at which a window of `durationMs` has a
 * unit free, or null if none is in sight (something open-ended holds them).
 *
 * Only `from` and the moments something ends need checking: if a later start
 * were free, sliding it back to the last end before it could not add any
 * blocker, because none ends in between. So the first free candidate is the
 * first free moment.
 */
export function nextFreeAt(
  blockers: Blocker[],
  unitsTotal: number,
  from: Date,
  durationMs: number,
): Date | null {
  const candidates = [
    from.getTime(),
    ...blockers
      .map((b) => b.endsAt?.getTime())
      .filter((e): e is number => e !== undefined && e > from.getTime()),
  ].sort((a, b) => a - b);

  for (const at of candidates) {
    const start = new Date(at);
    if (unitsBlocked(blockers, start, new Date(at + durationMs)) < unitsTotal)
      return start;
  }
  return null;
}

/**
 * Why a bike is taken at a moment, in the words the site uses. A hold wins
 * over a booking: "in for service" is the more useful thing to be told.
 */
function publicReason(blockers: Blocker[], at: Date): Blocker["reason"] {
  const now = blockers.filter(
    (b) => b.startsAt <= at && (b.endsAt === null || b.endsAt > at),
  );
  return now.find((b) => b.kind === "hold")?.reason ?? "booked";
}

/* ===================================================================== */
/* Availability — open, because the fleet page asks it before booking    */
/* ===================================================================== */

const availabilityQuery = z
  .object({
    startsAt: instant,
    endsAt: instant,
    /** Narrow to one model; omitted, the answer covers the whole fleet. */
    bikeSlug: z.string().trim().min(1).max(120).optional(),
  })
  .strict()
  .refine((v) => v.endsAt > v.startsAt, {
    path: ["endsAt"],
    message: "The return time has to be after the pickup time.",
  });

/**
 * How many of each published model are free for a window, and what it costs.
 *
 * Open deliberately: the fleet page shows "3 left for your dates" before
 * anybody has typed a name, and gating that behind sign-in would mean the
 * prices on the public site could not be the real ones.
 *
 * It leaks only what the fleet page already shows — which models exist and
 * how many of each the business owns. That is a shop window, not a secret.
 */
rentalsRouter.get(
  "/availability",
  asyncHandler(async (req, res) => {
    const query = parseOr400(availabilityQuery, req.query);
    const days = chargedDays(query.startsAt, query.endsAt);

    const bikes = await db
      .select({
        id: t.rentalBikes.id,
        slug: t.rentalBikes.slug,
        name: t.rentalBikes.name,
        unitsTotal: t.rentalBikes.unitsTotal,
        pricePerDay: t.rentalBikes.pricePerDay,
        pricePerWeek: t.rentalBikes.pricePerWeek,
        pricePerMonth: t.rentalBikes.pricePerMonth,
        deposit: t.rentalBikes.deposit,
      })
      .from(t.rentalBikes)
      .where(
        query.bikeSlug
          ? and(
              eq(t.rentalBikes.status, "published"),
              eq(t.rentalBikes.slug, query.bikeSlug),
            )
          : eq(t.rentalBikes.status, "published"),
      )
      .orderBy(asc(t.rentalBikes.sortOrder), asc(t.rentalBikes.pricePerDay));

    if (bikes.length === 0) {
      res.json({ data: [], meta: { days } });
      return;
    }

    /*
     * One grouped query for every model rather than one per model. The fleet
     * page asks about all of them at once, and twenty round trips to answer
     * one page is how a listing gets slow as the fleet grows.
     */
    const takenBy = await blockedUnitsByBike(
      db,
      bikes.map((b) => b.id),
      query.startsAt,
      query.endsAt,
    );

    /*
     * For a model with nothing free, when it next is — for a window the same
     * length — so the page can offer a date instead of only a refusal.
     */
    const full = bikes.filter((b) => (takenBy.get(b.id) ?? 0) >= b.unitsTotal);
    const blockers =
      full.length > 0
        ? await loadBlockers(
            db,
            full.map((b) => b.id),
            query.startsAt,
          )
        : [];
    const duration = query.endsAt.getTime() - query.startsAt.getTime();

    res.json({
      data: bikes.map((bike) => {
        const out = takenBy.get(bike.id) ?? 0;
        const unitsAvailable = Math.max(0, bike.unitsTotal - out);
        const mine = blockers.filter((b) => b.bikeId === bike.id);
        const next =
          unitsAvailable > 0
            ? null
            : nextFreeAt(mine, bike.unitsTotal, query.startsAt, duration);
        return {
          slug: bike.slug,
          name: bike.name,
          unitsTotal: bike.unitsTotal,
          unitsAvailable,
          days,
          total: quote(bike, days),
          deposit: bike.deposit,
          nextFreeAt: next ? next.toISOString() : null,
          reason:
            unitsAvailable > 0 ? null : publicReason(mine, query.startsAt),
        };
      }),
      meta: { days },
    });
  }),
);

/* ===================================================================== */
/* Taking a rental — open                                                */
/* ===================================================================== */

rentalsRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const input = parseOr400(rentalCreate, req.body);
    const days = chargedDays(input.startsAt, input.endsAt);

    const created = await db.transaction(async (tx) => {
      const found = await tx
        .select()
        .from(t.rentalBikes)
        .where(
          and(
            eq(t.rentalBikes.slug, input.bikeSlug),
            eq(t.rentalBikes.status, "published"),
          ),
        )
        .limit(1);

      const bike = found[0];
      if (!bike) {
        throw ApiError.notFound("That bike is not available to hire.");
      }

      /*
       * Counted inside the transaction, so the count and the insert that
       * depends on it cannot be separated by somebody else's booking. Under
       * Postgres's default READ COMMITTED two concurrent bookings of the last
       * unit can still both see it free, so the row is locked below rather
       * than trusted.
       */
      await tx.execute(
        sql`select 1 from ${t.rentalBikes} where ${t.rentalBikes.id} = ${bike.id} for update`,
      );

      /* Rentals and the office's holds, counted by the same rule. */
      const out =
        (
          await blockedUnitsByBike(tx, [bike.id], input.startsAt, input.endsAt)
        ).get(bike.id) ?? 0;
      if (out >= bike.unitsTotal) {
        throw new ApiError(
          409,
          "no_units_available",
          bike.unitsTotal === 1
            ? "That bike is not free for those dates."
            : "Every one of those is taken for those dates.",
        );
      }

      const rows = await tx
        .insert(t.rentals)
        .values({
          reference: await uniqueReference(tx),
          userId: req.user?.id ?? null,
          bikeId: bike.id,
          bikeName: bike.name,
          startsAt: input.startsAt,
          endsAt: input.endsAt,
          days,
          pickupLocation: input.pickupLocation,
          dropLocation: input.dropLocation ?? null,
          total: quote(bike, days),
          deposit: bike.deposit,
          riderName: input.riderName,
          riderEmail: input.riderEmail,
          riderPhone: input.riderPhone,
          licenceNumber: input.licenceNumber ?? null,
          riderNotes: input.riderNotes ?? null,
        })
        .returning();

      return rows[0]!;
    });

    await recordAudit(req, {
      action: "create",
      entity: "rentals",
      entityId: created.id,
      entityLabel: `${created.reference} — ${created.bikeName}`,
      after: {
        reference: created.reference,
        total: created.total,
        deposit: created.deposit,
      },
    });

    res.status(201).json({ data: created });
  }),
);

/* ===================================================================== */
/* Live status — open: is each bike free now, and if not, from when      */
/* ===================================================================== */

/** The shortest hire, and the window "free now" is asked about. */
const MIN_HIRE_MS = 4 * 3_600_000;

/**
 * Every published bike: how many are free right now, and when the next one
 * is if none are.
 *
 * Open, like `/availability`: it is what the fleet page and the bike page
 * print as "Available now" or "Back from 2 Jan". It says why a bike is away
 * only in the site's words — booked, in for service — and never the office's
 * note or who has it.
 */
rentalsRouter.get(
  "/status",
  asyncHandler(async (_req, res) => {
    const bikes = await db
      .select({
        id: t.rentalBikes.id,
        slug: t.rentalBikes.slug,
        unitsTotal: t.rentalBikes.unitsTotal,
      })
      .from(t.rentalBikes)
      .where(eq(t.rentalBikes.status, "published"));

    const now = new Date();
    const blockers = await loadBlockers(
      db,
      bikes.map((b) => b.id),
      now,
    );

    res.json({
      data: bikes.map((bike) => {
        const mine = blockers.filter((b) => b.bikeId === bike.id);
        const taken = unitsBlocked(
          mine,
          now,
          new Date(now.getTime() + MIN_HIRE_MS),
        );
        const unitsFree = Math.max(0, bike.unitsTotal - taken);
        const next =
          unitsFree > 0
            ? null
            : nextFreeAt(mine, bike.unitsTotal, now, MIN_HIRE_MS);
        return {
          slug: bike.slug,
          unitsTotal: bike.unitsTotal,
          unitsFree,
          nextFreeAt: next ? next.toISOString() : null,
          reason: unitsFree > 0 ? null : publicReason(mine, now),
        };
      }),
    });
  }),
);

/* ===================================================================== */
/* The office's board: every bike, what is out, what is coming           */
/* ===================================================================== */

/** Midnight in India on the day `offset` days from today, as an instant. */
function istMidnight(offset: number): Date {
  const ist = new Date(Date.now() + 5.5 * 3_600_000);
  const day = ist.toISOString().slice(0, 10);
  const at = new Date(`${day}T00:00:00+05:30`);
  at.setUTCDate(at.getUTCDate() + offset);
  return at;
}

const BOARD_DAYS = 14;

rentalsRouter.get(
  "/board",
  requireStaff,
  asyncHandler(async (_req, res) => {
    const bikes = await db
      .select({
        id: t.rentalBikes.id,
        slug: t.rentalBikes.slug,
        name: t.rentalBikes.name,
        category: t.rentalBikes.category,
        image: t.rentalBikes.image,
        status: t.rentalBikes.status,
        unitsTotal: t.rentalBikes.unitsTotal,
      })
      .from(t.rentalBikes)
      .where(sql`${t.rentalBikes.status}::text <> 'archived'`)
      .orderBy(asc(t.rentalBikes.sortOrder), asc(t.rentalBikes.pricePerDay));

    const ids = bikes.map((b) => b.id);
    const now = new Date();
    const horizon = istMidnight(30);

    const [blockers, rentals, holds] = await Promise.all([
      loadBlockers(db, ids, istMidnight(0)),
      ids.length === 0
        ? []
        : db
            .select({
              bikeId: t.rentals.bikeId,
              reference: t.rentals.reference,
              riderName: t.rentals.riderName,
              riderPhone: t.rentals.riderPhone,
              startsAt: t.rentals.startsAt,
              endsAt: t.rentals.endsAt,
              status: t.rentals.status,
            })
            .from(t.rentals)
            .where(
              and(
                inArray(t.rentals.bikeId, ids),
                inArray(t.rentals.status, [...HOLDING_STATUSES]),
                lt(t.rentals.startsAt, horizon),
                sql`(${t.rentals.endsAt} > ${now} or ${t.rentals.status} = 'out')`,
              ),
            )
            .orderBy(asc(t.rentals.startsAt)),
      ids.length === 0
        ? []
        : db
            .select()
            .from(t.rentalHolds)
            .where(
              and(
                inArray(t.rentalHolds.bikeId, ids),
                sql`(${t.rentalHolds.endsAt} is null or ${t.rentalHolds.endsAt} > ${now})`,
              ),
            )
            .orderBy(asc(t.rentalHolds.startsAt)),
    ]);

    res.json({
      data: bikes.map((bike) => {
        const mine = blockers.filter((b) => b.bikeId === bike.id);
        const taken = unitsBlocked(
          mine,
          now,
          new Date(now.getTime() + MIN_HIRE_MS),
        );
        const unitsFree = Math.max(0, bike.unitsTotal - taken);
        const next =
          unitsFree > 0
            ? null
            : nextFreeAt(mine, bike.unitsTotal, now, MIN_HIRE_MS);

        const days = Array.from({ length: BOARD_DAYS }, (_, i) => {
          const start = istMidnight(i);
          return {
            date: new Date(start.getTime() + 5.5 * 3_600_000)
              .toISOString()
              .slice(0, 10),
            taken: unitsBlocked(mine, start, istMidnight(i + 1)),
          };
        });

        const bikeRentals = rentals.filter((r) => r.bikeId === bike.id);
        return {
          ...bike,
          unitsFree,
          nextFreeAt: next ? next.toISOString() : null,
          reason: unitsFree > 0 ? null : publicReason(mine, now),
          out: bikeRentals
            .filter((r) => r.status === "out")
            .map((r) => ({ ...r, overdue: r.endsAt < now })),
          upcoming: bikeRentals.filter((r) => r.status !== "out").slice(0, 6),
          holds: holds.filter((h) => h.bikeId === bike.id),
          days,
          overbooked: days.filter((d) => d.taken > bike.unitsTotal).length,
        };
      }),
      meta: { days: BOARD_DAYS },
    });
  }),
);

/* ===================================================================== */
/* Holds: taking a bike off the road, and putting it back                */
/* ===================================================================== */

const holdCreate = z
  .object({
    bikeId: z.string().uuid(),
    units: z.number().int().min(1).max(99),
    reason: z.enum(["service", "repair", "reserved", "other"]),
    note: z.string().trim().max(2000).nullable().optional(),
    /** Omitted: from now. */
    startsAt: instant.optional(),
    /** Null or omitted: until further notice. */
    endsAt: instant.nullable().optional(),
  })
  .strict();

rentalsRouter.post(
  "/holds",
  requireStaff,
  asyncHandler(async (req, res) => {
    const input = parseOr400(holdCreate, req.body);
    const startsAt = input.startsAt ?? new Date();
    const endsAt = input.endsAt ?? null;

    if (endsAt && endsAt <= startsAt) {
      throw new ApiError(
        400,
        "bad_request",
        "The bike has to come back after it goes off the road.",
        {
          endsAt: "The return has to be after the start.",
        },
      );
    }

    const found = await db
      .select({
        id: t.rentalBikes.id,
        name: t.rentalBikes.name,
        unitsTotal: t.rentalBikes.unitsTotal,
      })
      .from(t.rentalBikes)
      .where(eq(t.rentalBikes.id, input.bikeId))
      .limit(1);
    const bike = found[0];
    if (!bike) throw ApiError.notFound("No bike with that id.");

    if (input.units > bike.unitsTotal) {
      throw new ApiError(
        400,
        "bad_request",
        `There ${bike.unitsTotal === 1 ? "is only one" : `are only ${bike.unitsTotal}`} of these.`,
        { units: "More than the fleet has." },
      );
    }

    const rows = await db
      .insert(t.rentalHolds)
      .values({
        bikeId: bike.id,
        units: input.units,
        reason: input.reason,
        note: input.note ?? null,
        startsAt,
        endsAt,
        createdBy: req.user?.id ?? null,
      })
      .returning();
    const hold = rows[0]!;

    await recordAudit(req, {
      action: "hold",
      entity: "rental_bikes",
      entityId: bike.id,
      entityLabel: bike.name,
      after: {
        units: hold.units,
        reason: hold.reason,
        startsAt: hold.startsAt,
        endsAt: hold.endsAt,
      },
    });

    res.status(201).json({ data: hold });
  }),
);

const holdUpdate = z
  .object({
    /** Null: until further notice. */
    endsAt: instant.nullable(),
  })
  .strict();

/** Moving the date a bike is due back: the repair took longer. */
rentalsRouter.patch(
  "/holds/:id",
  requireStaff,
  asyncHandler(async (req, res) => {
    const input = parseOr400(holdUpdate, req.body);
    const id = z.string().uuid().safeParse(req.params.id);
    if (!id.success) throw ApiError.notFound("No such hold.");

    const found = await db
      .select()
      .from(t.rentalHolds)
      .where(eq(t.rentalHolds.id, id.data))
      .limit(1);
    const before = found[0];
    if (!before) throw ApiError.notFound("No such hold.");

    if (input.endsAt && input.endsAt <= before.startsAt) {
      throw new ApiError(
        400,
        "bad_request",
        "The return has to be after the start.",
        {
          endsAt: "The return has to be after the start.",
        },
      );
    }

    const rows = await db
      .update(t.rentalHolds)
      .set({ endsAt: input.endsAt })
      .where(eq(t.rentalHolds.id, before.id))
      .returning();

    await recordAudit(req, {
      action: "hold-moved",
      entity: "rental_bikes",
      entityId: before.bikeId,
      before: { endsAt: before.endsAt },
      after: { endsAt: input.endsAt },
    });

    res.json({ data: rows[0] });
  }),
);

/**
 * Back on the road, now.
 *
 * A hold already under way is ended at this moment rather than deleted, so
 * the record of the bike having been in the workshop survives. One that has
 * not started yet never happened, and goes.
 */
rentalsRouter.post(
  "/holds/:id/release",
  requireStaff,
  asyncHandler(async (req, res) => {
    const id = z.string().uuid().safeParse(req.params.id);
    if (!id.success) throw ApiError.notFound("No such hold.");

    const found = await db
      .select()
      .from(t.rentalHolds)
      .where(eq(t.rentalHolds.id, id.data))
      .limit(1);
    const hold = found[0];
    if (!hold) throw ApiError.notFound("No such hold.");

    const now = new Date();
    if (hold.startsAt >= now) {
      await db.delete(t.rentalHolds).where(eq(t.rentalHolds.id, hold.id));
    } else if (hold.endsAt === null || hold.endsAt > now) {
      await db
        .update(t.rentalHolds)
        .set({ endsAt: now })
        .where(eq(t.rentalHolds.id, hold.id));
    }

    await recordAudit(req, {
      action: "hold-released",
      entity: "rental_bikes",
      entityId: hold.bikeId,
      before: { units: hold.units, reason: hold.reason, endsAt: hold.endsAt },
    });

    res.json({ data: { released: true } });
  }),
);

/* ===================================================================== */
/* The office                                                            */
/* ===================================================================== */

const officeQuery = z
  .object({
    q: z.string().trim().max(200).optional(),
    status: z.string().trim().max(120).optional(),
    /** Which date the range applies to: the hire, or when it was booked. */
    on: z.enum(["start", "booked"]).optional(),
    from: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a date like 2027-03-05.")
      .optional(),
    to: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a date like 2027-03-05.")
      .optional(),
    limit: z.string().optional(),
    offset: z.string().optional(),
  })
  .strict()
  .refine((v) => !v.from || !v.to || v.from <= v.to, {
    path: ["to"],
    message: "The end of the range is before its start.",
  });

/** Midnight UTC on the day after `date`, as the exclusive end of a range. */
function dayAfter(date: string): Date {
  const end = new Date(`${date}T00:00:00.000Z`);
  end.setUTCDate(end.getUTCDate() + 1);
  return end;
}

rentalsRouter.get(
  "/",
  requireStaff,
  asyncHandler(async (req, res) => {
    const { limit, offset } = pagination(req);
    const query = parseOr400(officeQuery, req.query);

    const filters: SQL[] = [];

    if (query.q) {
      const like = `%${query.q}%`;
      filters.push(
        or(
          ilike(t.rentals.reference, like),
          ilike(t.rentals.riderName, like),
          ilike(t.rentals.riderEmail, like),
          ilike(t.rentals.riderPhone, like),
          ilike(t.rentals.bikeName, like),
        )!,
      );
    }

    if (query.status) {
      const statuses = query.status
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      if (statuses.length > 0) {
        /*
         * Compared as text. `eq` on an enum column makes Postgres parse the
         * value before comparing, so a status that is not a member of the
         * enum is a 22P02 and a 500 rather than an empty list — the same trap
         * that `findOne` hit on `state_slug`.
         */
        filters.push(
          sql`${t.rentals.status}::text in ${sql`(${sql.join(
            statuses.map((s) => sql`${s}`),
            sql`, `,
          )})`}`,
        );
      }
    }

    if (query.from || query.to) {
      const column =
        query.on === "booked" ? t.rentals.bookedAt : t.rentals.startsAt;
      if (query.from) {
        filters.push(gte(column, new Date(`${query.from}T00:00:00.000Z`)));
      }
      if (query.to) {
        /*
         * Both columns are timestamps and the filter is a date, so the end of
         * the range is midnight on the following day. Comparing against the
         * date itself would exclude everything that happened after midnight
         * on the last day of the range.
         */
        filters.push(lt(column, dayAfter(query.to)));
      }
    }

    const where = filters.length > 0 ? and(...filters) : undefined;

    const [rows, counted, money] = await Promise.all([
      db
        .select()
        .from(t.rentals)
        .where(where)
        .orderBy(desc(t.rentals.bookedAt))
        .limit(limit)
        .offset(offset),

      db
        .select({ n: sql<number>`count(*)::int` })
        .from(t.rentals)
        .where(where),

      /*
       * Totals for the filtered set, excluding cancellations — a cancelled
       * hire is not revenue, and a figure that includes it is one the office
       * has to mentally subtract from.
       */
      db
        .select({
          valueBooked: sql<number>`coalesce(sum(${t.rentals.total}), 0)::int`,
          valuePaid: sql<number>`coalesce(sum(${t.rentals.amountPaid}), 0)::int`,
          deposits: sql<number>`coalesce(sum(${t.rentals.deposit}), 0)::int`,
        })
        .from(t.rentals)
        .where(
          where
            ? and(where, sql`${t.rentals.status}::text <> 'cancelled'`)
            : sql`${t.rentals.status}::text <> 'cancelled'`,
        ),
    ]);

    res.json({
      data: rows,
      meta: {
        total: counted[0]?.n ?? 0,
        limit,
        offset,
        valueBooked: money[0]?.valueBooked ?? 0,
        valuePaid: money[0]?.valuePaid ?? 0,
        deposits: money[0]?.deposits ?? 0,
      },
    });
  }),
);

rentalsRouter.get(
  "/:reference",
  requireStaff,
  asyncHandler(async (req, res) => {
    const found = await db
      .select()
      .from(t.rentals)
      .where(eq(t.rentals.reference, req.params.reference!))
      .limit(1);

    const rental = found[0];
    if (!rental) throw ApiError.notFound("No rental with that reference.");

    res.json({ data: rental });
  }),
);

const officeUpdate = z
  .object({
    status: z.enum([
      "pending-payment",
      "confirmed",
      "out",
      "returned",
      "cancelled",
    ]),
  })
  .strict()
  .or(
    z
      .object({
        amountPaid: z.number().int().nonnegative(),
      })
      .strict(),
  )
  .or(
    z
      .object({
        staffNotes: z.string().max(8000).nullable(),
      })
      .strict(),
  );

/**
 * One field at a time, on purpose.
 *
 * Each of the three is a different action in the office — marking it paid,
 * handing the keys over, leaving a note — and each gets its own audit entry
 * saying which. A single PATCH taking all three would record "updated
 * rental" and leave somebody reading the log to work out what changed.
 *
 * Collecting and returning are derived from the status rather than being
 * separate fields the office has to remember to set: moving a rental to
 * `out` stamps `collected_at`, and `returned` stamps `returned_at`.
 */
rentalsRouter.patch(
  "/:reference",
  requireStaff,
  asyncHandler(async (req, res) => {
    const input = parseOr400(officeUpdate, req.body);

    const found = await db
      .select()
      .from(t.rentals)
      .where(eq(t.rentals.reference, req.params.reference!))
      .limit(1);

    const before = found[0];
    if (!before) throw ApiError.notFound("No rental with that reference.");

    const patch: Partial<typeof t.rentals.$inferInsert> = {
      updatedAt: new Date(),
    };

    if ("status" in input) {
      patch.status = input.status;
      if (input.status === "out" && before.collectedAt === null) {
        patch.collectedAt = new Date();
      }
      if (input.status === "returned" && before.returnedAt === null) {
        patch.returnedAt = new Date();
        /* A bike cannot come back without having gone out. */
        if (before.collectedAt === null) patch.collectedAt = new Date();
      }
    }

    if ("amountPaid" in input) {
      if (input.amountPaid > before.total + before.deposit) {
        throw new ApiError(
          400,
          "bad_request",
          `That is more than the hire and the deposit together (₹${(
            before.total + before.deposit
          ).toLocaleString("en-IN")}).`,
        );
      }
      patch.amountPaid = input.amountPaid;
    }

    if ("staffNotes" in input) patch.staffNotes = input.staffNotes;

    const updated = await db
      .update(t.rentals)
      .set(patch)
      .where(eq(t.rentals.id, before.id))
      .returning();

    const changed = Object.keys(input)[0]!;

    await recordAudit(req, {
      action:
        changed === "status"
          ? "status"
          : changed === "amountPaid"
            ? "payment"
            : "note",
      entity: "rentals",
      entityId: before.id,
      entityLabel: `${before.reference} — ${before.bikeName}`,
      before: { [changed]: before[changed as keyof typeof before] },
      after: { [changed]: input[changed as keyof typeof input] },
    });

    res.json({ data: updated[0] });
  }),
);

/**
 * A reference in BeepDrive's own series: `BD-7K2M4Q`.
 *
 * Its own prefix rather than `HOW-`, because a customer of one brand reading
 * the other's initials down the phone is a support call. The alphabet omits
 * I, O, 0 and 1 for the same reason the trip references do: those are the
 * four people mishear.
 */
async function uniqueReference(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
): Promise<string> {
  const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  for (let attempt = 0; attempt < 8; attempt += 1) {
    let body = "";
    const bytes = new Uint8Array(6);
    crypto.getRandomValues(bytes);
    for (const b of bytes) body += ALPHABET[b % ALPHABET.length];
    const reference = `BD-${body}`;

    const clash = await tx
      .select({ id: t.rentals.id })
      .from(t.rentals)
      .where(eq(t.rentals.reference, reference))
      .limit(1);
    if (clash.length === 0) return reference;
  }
  throw new ApiError(
    500,
    "reference_generation_failed",
    "Could not allocate a rental reference. Please try again.",
  );
}
