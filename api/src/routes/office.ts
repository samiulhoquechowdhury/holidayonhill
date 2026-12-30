import { Router } from "express";
import {
  and,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  isNull,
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
import { requireAdmin, requireStaff } from "../middleware/session";

/**
 * The office's inbox: enquiries and planner requests, and the figures above
 * them.
 *
 * Both tables are worked the same way — triaged, assigned, annotated, closed
 * — so they share the handler shapes below. They are not merged into one
 * resource: an enquiry is a sentence somebody typed and a trip request is a
 * priced itinerary, and a list that mixes them cannot sort by value.
 */
export const officeRouter: Router = Router();

officeRouter.use(requireStaff);

const triage = z
  .object({
    staffNotes: z.string().max(8000).nullable().optional(),
    /** Null unassigns. */
    assignedToUserId: z.string().uuid().nullable().optional(),
  })
  .strict();

const enquiryUpdate = triage.extend({
  status: z.enum(["new", "in_progress", "closed"]).optional(),
});

const tripRequestUpdate = triage.extend({
  status: z
    .enum(["new", "in_progress", "quoted", "confirmed", "lost", "closed"])
    .optional(),
});

/* ===================================================================== */
/* Enquiries                                                             */
/* ===================================================================== */

officeRouter.get(
  "/enquiries",
  asyncHandler(async (req, res) => {
    const { limit, offset } = pagination(req);
    const where: (SQL | undefined)[] = [];

    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    if (q) {
      where.push(
        or(
          ilike(t.enquiries.name, `%${q}%`),
          ilike(t.enquiries.email, `%${q}%`),
          ilike(t.enquiries.message, `%${q}%`),
        ),
      );
    }
    if (typeof req.query.status === "string" && req.query.status.trim()) {
      where.push(
        inArray(
          t.enquiries.status,
          req.query.status.split(",").map((s) => s.trim()) as never[],
        ),
      );
    }
    /* `?mine=1` — the only filter anybody actually uses every morning. */
    if (req.query.mine === "1") {
      where.push(eq(t.enquiries.assignedToUserId, req.user!.id));
    }
    if (req.query.unassigned === "1") {
      where.push(isNull(t.enquiries.assignedToUserId));
    }

    const predicate = where.length
      ? and(...where.filter((p): p is SQL => Boolean(p)))
      : undefined;

    const [rows, counted] = await Promise.all([
      db
        .select()
        .from(t.enquiries)
        .where(predicate)
        .orderBy(desc(t.enquiries.createdAt))
        .limit(limit)
        .offset(offset),
      db
        .select({ total: sql<number>`count(*)::int` })
        .from(t.enquiries)
        .where(predicate),
    ]);

    res.json({
      data: rows,
      meta: { total: counted[0]?.total ?? 0, limit, offset },
    });
  }),
);

officeRouter.patch(
  "/enquiries/:id",
  asyncHandler(async (req, res) => {
    const values = parseOr400(enquiryUpdate, req.body);
    if (Object.keys(values).length === 0) {
      throw ApiError.badRequest("No fields to change were sent.");
    }
    const [row] = await db
      .update(t.enquiries)
      .set({
        ...values,
        /*
         * `handled_at` is stamped when the status first leaves `new`, and
         * never overwritten after. It answers "how long did this sit before
         * anyone touched it", which is the number worth having; overwriting
         * it on every later edit would turn it into a second `updated_at`.
         */
        ...(values.status && values.status !== "new"
          ? { handledAt: sql`coalesce(${t.enquiries.handledAt}, now())` }
          : {}),
      } as never)
      .where(eq(t.enquiries.id, req.params.id!))
      .returning();
    if (!row) throw ApiError.notFound("No enquiry with that id.");

    await recordAudit(req, {
      action: "update",
      entity: "enquiries",
      entityId: row.id,
      entityLabel: row.email,
      after: values,
    });

    res.json({ data: row });
  }),
);

/* ===================================================================== */
/* Trip requests                                                         */
/* ===================================================================== */

officeRouter.get(
  "/trip-requests",
  asyncHandler(async (req, res) => {
    const { limit, offset } = pagination(req);
    const where: (SQL | undefined)[] = [];

    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    if (q) {
      where.push(
        or(
          ilike(t.tripRequests.reference, `%${q}%`),
          ilike(t.tripRequests.leadName, `%${q}%`),
          ilike(t.tripRequests.leadEmail, `%${q}%`),
        ),
      );
    }
    if (typeof req.query.status === "string" && req.query.status.trim()) {
      where.push(
        inArray(
          t.tripRequests.status,
          req.query.status.split(",").map((s) => s.trim()) as never[],
        ),
      );
    }
    if (req.query.mine === "1") {
      where.push(eq(t.tripRequests.assignedToUserId, req.user!.id));
    }

    const predicate = where.length
      ? and(...where.filter((p): p is SQL => Boolean(p)))
      : undefined;

    const [rows, counted, value] = await Promise.all([
      db
        .select()
        .from(t.tripRequests)
        .where(predicate)
        .orderBy(desc(t.tripRequests.createdAt))
        .limit(limit)
        .offset(offset),
      db
        .select({ total: sql<number>`count(*)::int` })
        .from(t.tripRequests)
        .where(predicate),
      db
        .select({
          quoted: sql<number>`coalesce(sum(${t.tripRequests.total}), 0)::int`,
        })
        .from(t.tripRequests)
        .where(predicate),
    ]);

    res.json({
      data: rows,
      meta: {
        total: counted[0]?.total ?? 0,
        limit,
        offset,
        valueQuoted: value[0]?.quoted ?? 0,
      },
    });
  }),
);

officeRouter.get(
  "/trip-requests/:key",
  asyncHandler(async (req, res) => {
    const key = req.params.key!;
    const rows = await db
      .select()
      .from(t.tripRequests)
      .where(
        or(
          UUID_RE.test(key) ? eq(t.tripRequests.id, key) : undefined,
          eq(t.tripRequests.reference, key),
        ),
      )
      .limit(1);
    if (!rows[0])
      throw ApiError.notFound("No trip request with that reference.");
    res.json({ data: rows[0] });
  }),
);

officeRouter.patch(
  "/trip-requests/:id",
  asyncHandler(async (req, res) => {
    const values = parseOr400(tripRequestUpdate, req.body);
    if (Object.keys(values).length === 0) {
      throw ApiError.badRequest("No fields to change were sent.");
    }
    const [row] = await db
      .update(t.tripRequests)
      .set({
        ...values,
        ...(values.status && values.status !== "new"
          ? { handledAt: sql`coalesce(${t.tripRequests.handledAt}, now())` }
          : {}),
      } as never)
      .where(eq(t.tripRequests.id, req.params.id!))
      .returning();
    if (!row) throw ApiError.notFound("No trip request with that id.");

    await recordAudit(req, {
      action: "update",
      entity: "trip_requests",
      entityId: row.id,
      entityLabel: row.reference,
      after: values,
    });

    res.json({ data: row });
  }),
);

/* ===================================================================== */
/* The dashboard                                                         */
/* ===================================================================== */

/**
 * The figures on the admin's front page.
 *
 * ## Why one endpoint and not six
 *
 * The dashboard needs about a dozen numbers. As separate endpoints that is a
 * dozen round trips on page load, each with its own session lookup. As one,
 * it is one request and the queries run concurrently against the pool.
 *
 * ## Why "needs attention" is a count and not a list
 *
 * The page shows a number and links to the filtered list. Returning the rows
 * as well would mean this endpoint grows every time the dashboard gains a
 * panel, and the lists already exist above with pagination and search.
 */
officeRouter.get(
  "/dashboard",
  asyncHandler(async (_req, res) => {
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 86_400_000);
    const today = now.toISOString().slice(0, 10);

    const [
      enquiryCounts,
      tripCounts,
      bookingCounts,
      money,
      recentMoney,
      upcoming,
      lowSeats,
      contentCounts,
      departuresByMonth,
      recentActivity,
    ] = await Promise.all([
      db
        .select({ status: t.enquiries.status, n: sql<number>`count(*)::int` })
        .from(t.enquiries)
        .groupBy(t.enquiries.status),
      db
        .select({
          status: t.tripRequests.status,
          n: sql<number>`count(*)::int`,
        })
        .from(t.tripRequests)
        .groupBy(t.tripRequests.status),
      db
        .select({ status: t.bookings.status, n: sql<number>`count(*)::int` })
        .from(t.bookings)
        .groupBy(t.bookings.status),
      /* Lifetime, excluding cancellations — a cancelled trip is not revenue. */
      db
        .select({
          booked: sql<number>`coalesce(sum(${t.bookings.total}), 0)::int`,
          paid: sql<number>`coalesce(sum(${t.bookings.amountPaid}), 0)::int`,
          outstanding: sql<number>`coalesce(sum(${t.bookings.total} - ${t.bookings.amountPaid}), 0)::int`,
        })
        .from(t.bookings)
        .where(sql`${t.bookings.status} <> 'cancelled'`),
      db
        .select({
          received: sql<number>`coalesce(sum(${t.payments.amount}), 0)::int`,
        })
        .from(t.payments)
        .where(gte(t.payments.receivedAt, thirtyDaysAgo)),
      /* Departing within the next 30 days and not cancelled. */
      db
        .select({ n: sql<number>`count(*)::int` })
        .from(t.bookings)
        .where(
          and(
            gte(t.bookings.startDate, today),
            lt(
              t.bookings.startDate,
              new Date(now.getTime() + 30 * 86_400_000)
                .toISOString()
                .slice(0, 10),
            ),
            sql`${t.bookings.status} <> 'cancelled'`,
          ),
        ),
      /*
       * Departures nearly full, so the office can decide whether to open
       * another. Future-dated only: a sold-out date last March is not news.
       */
      db
        .select({ n: sql<number>`count(*)::int` })
        .from(t.departures)
        .where(
          and(
            gte(t.departures.date, today),
            lt(t.departures.seatsLeft, 3),
            sql`${t.departures.seatsLeft} > 0`,
          ),
        ),
      db
        .select({
          tours: sql<number>`(select count(*) from ${t.tours} where status = 'published')::int`,
          tourDrafts: sql<number>`(select count(*) from ${t.tours} where status = 'draft')::int`,
          homestays: sql<number>`(select count(*) from ${t.homestays} where status = 'published')::int`,
          expeditions: sql<number>`(select count(*) from ${t.motorcycleTours} where status = 'published')::int`,
          events: sql<number>`(select count(*) from ${t.events} where status = 'published')::int`,
          activities: sql<number>`(select count(*) from ${t.activities} where status = 'published')::int`,
        })
        .from(sql`(select 1) as _`),
      /*
       * Departures per month for the next year.
       *
       * Grouped in SQL, not by fetching rows and counting in JavaScript. The
       * table holds 233 rows today and the page needs twelve numbers; pulling
       * every row across the wire to reduce it in the browser is work that
       * scales with the catalogue instead of with the answer.
       *
       * `date_trunc` gives a real month boundary rather than a formatted
       * string, so the ordering is chronological and not alphabetical — the
       * bug that puts April before January.
       */
      db
        .select({
          month: sql<string>`to_char(date_trunc('month', ${t.departures.date}), 'YYYY-MM')`,
          departures: sql<number>`count(*)::int`,
          seatsLeft: sql<number>`coalesce(sum(${t.departures.seatsLeft}), 0)::int`,
        })
        .from(t.departures)
        .where(
          and(
            gte(t.departures.date, today),
            lt(
              t.departures.date,
              new Date(now.getTime() + 365 * 86_400_000)
                .toISOString()
                .slice(0, 10),
            ),
          ),
        )
        .groupBy(sql`date_trunc('month', ${t.departures.date})`)
        .orderBy(sql`date_trunc('month', ${t.departures.date})`),

      db
        .select({
          action: t.auditLog.action,
          entity: t.auditLog.entity,
          entityLabel: t.auditLog.entityLabel,
          actorEmail: t.auditLog.actorEmail,
          createdAt: t.auditLog.createdAt,
        })
        .from(t.auditLog)
        .orderBy(desc(t.auditLog.createdAt))
        .limit(12),
    ]);

    /** `[{status, n}]` -> `{status: n}`, with zeroes for the absent ones. */
    const tally = (
      rows: { status: string; n: number }[],
      statuses: string[],
    ): Record<string, number> => {
      const out: Record<string, number> = {};
      for (const s of statuses) out[s] = 0;
      for (const r of rows) out[r.status] = r.n;
      return out;
    };

    res.json({
      data: {
        enquiries: tally(enquiryCounts, ["new", "in_progress", "closed"]),
        tripRequests: tally(tripCounts, [
          "new",
          "in_progress",
          "quoted",
          "confirmed",
          "lost",
          "closed",
        ]),
        bookings: tally(bookingCounts, [
          "pending-payment",
          "confirmed",
          "completed",
          "cancelled",
        ]),
        money: {
          ...(money[0] ?? { booked: 0, paid: 0, outstanding: 0 }),
          receivedLast30Days: recentMoney[0]?.received ?? 0,
        },
        attention: {
          departingWithin30Days: upcoming[0]?.n ?? 0,
          departuresNearlyFull: lowSeats[0]?.n ?? 0,
          newEnquiries: tally(enquiryCounts, ["new"]).new,
          newTripRequests: tally(tripCounts, ["new"]).new,
        },
        content: contentCounts[0] ?? {},
        departuresByMonth,
        recentActivity,
      },
    });
  }),
);

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/* ===================================================================== */
/* The audit log                                                         */
/* ===================================================================== */

/**
 * Who did what, and who signed in.
 *
 * ## Administrators only
 *
 * The rest of this router is `requireStaff`. This one is not, and the reason
 * is that the log is a record *of* the staff: it names who changed a price
 * and whose sign-in failed four times last night. Letting every staff account
 * read it makes the thing that is supposed to hold people to account into
 * something they can watch each other with, and makes a compromised staff
 * account a way to learn which administrator to target next.
 *
 * It is mounted on this router rather than its own so it inherits the session
 * middleware, with the role tightened per-route.
 *
 * ## Nothing writes here
 *
 * There is no POST, PATCH or DELETE, deliberately. An audit log an
 * administrator can edit is not one, and the usual argument for a delete —
 * that the table grows for ever — is answered by a retention job, not by a
 * button. If one is ever needed it belongs in a migration somebody has to
 * review.
 */
const auditQuery = z
  .object({
    /** Free text over the actor's email and the thing acted on. */
    q: z.string().trim().max(200).optional(),
    /** Comma-separated. `login` and `login-failed` are the sign-in ones. */
    action: z.string().trim().max(200).optional(),
    /** The table acted on: `tours`, `bookings`, `users`. */
    entity: z.string().trim().max(60).optional(),
    /** Inclusive, as YYYY-MM-DD, over the day the entry was written. */
    from: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a date like 2026-12-21.")
      .optional(),
    to: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a date like 2026-12-21.")
      .optional(),

    /*
     * Declared, not used: `pagination(req)` reads these off the request
     * itself. They are listed so that `.strict()` keeps its point — an
     * unknown parameter is still a 400 rather than a filter silently doing
     * nothing — without rejecting the two every list in the API accepts.
     */
    limit: z.string().optional(),
    offset: z.string().optional(),
  })
  .strict()
  .refine((v) => !v.from || !v.to || v.from <= v.to, {
    path: ["to"],
    message: "The end of the range is before its start.",
  });

officeRouter.get(
  "/audit",
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { limit, offset } = pagination(req);
    const query = parseOr400(auditQuery, req.query);

    const filters: SQL[] = [];

    if (query.q) {
      const like = `%${query.q}%`;
      filters.push(
        or(
          ilike(t.auditLog.actorEmail, like),
          ilike(t.auditLog.entityLabel, like),
        )!,
      );
    }

    if (query.action) {
      const actions = query.action
        .split(",")
        .map((a) => a.trim())
        .filter(Boolean);
      if (actions.length > 0) filters.push(inArray(t.auditLog.action, actions));
    }

    if (query.entity) filters.push(eq(t.auditLog.entity, query.entity));

    if (query.from)
      filters.push(gte(t.auditLog.createdAt, new Date(query.from)));
    /*
     * `createdAt` is a timestamp and the filter is a date, so the end of the
     * range has to be midnight on the *following* day. Comparing against the
     * given date directly would exclude everything that happened after
     * midnight on the last day of the range, which is all of it.
     */
    if (query.to) {
      const after = new Date(query.to);
      after.setUTCDate(after.getUTCDate() + 1);
      filters.push(lt(t.auditLog.createdAt, after));
    }

    const where = filters.length > 0 ? and(...filters) : undefined;

    const [rows, counted, actions] = await Promise.all([
      db
        .select({
          id: t.auditLog.id,
          action: t.auditLog.action,
          entity: t.auditLog.entity,
          entityId: t.auditLog.entityId,
          entityLabel: t.auditLog.entityLabel,
          actorEmail: t.auditLog.actorEmail,
          actorUserId: t.auditLog.actorUserId,
          before: t.auditLog.before,
          after: t.auditLog.after,
          ipAddress: t.auditLog.ipAddress,
          userAgent: t.auditLog.userAgent,
          createdAt: t.auditLog.createdAt,
        })
        .from(t.auditLog)
        .where(where)
        .orderBy(desc(t.auditLog.createdAt))
        .limit(limit)
        .offset(offset),

      db
        .select({ n: sql<number>`count(*)::int` })
        .from(t.auditLog)
        .where(where),

      /*
       * The actions actually present, for the filter buttons. Hard-coding the
       * list would mean a new kind of entry being recorded and never being
       * filterable until somebody noticed — and the whole point of the log is
       * the entries nobody was expecting.
       */
      db
        .select({ action: t.auditLog.action, n: sql<number>`count(*)::int` })
        .from(t.auditLog)
        .groupBy(t.auditLog.action)
        .orderBy(desc(sql`count(*)`)),
    ]);

    res.json({
      data: rows,
      meta: {
        total: counted[0]?.n ?? 0,
        limit,
        offset,
        actions,
      },
    });
  }),
);
