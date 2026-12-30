import { Router } from "express";
import { z } from "zod";
import { db } from "../db/client";
import * as t from "../db/schema/index";
import { asyncHandler, parseOr400 } from "../lib/http";
import { isoDate, rupees } from "../schemas/resources";

/**
 * What the public site sends in: enquiries and completed planner itineraries.
 *
 * ## Why this router has no session check
 *
 * Everything else in this service is behind `requireUser`, `requireStaff` or
 * `requireAdmin`. These two are deliberately open, because the forms they
 * serve are open: somebody asking a question about a trip has no account and
 * must not need one. Requiring sign-in before a phone number is how a travel
 * business loses leads.
 *
 * The trade is that anybody can post here. What limits the damage is that
 * these endpoints only ever *insert* into two tables nobody reads
 * automatically — an office person opens each one — and every field is
 * length-capped below. There is no rate limiting yet, which is the honest
 * gap: a determined party could fill the inbox. That wants a proxy-level
 * limit or a turnstile in front of the form, not an application check that an
 * attacker simply posts around.
 *
 * ## Why these are not the catalogue's generic CRUD
 *
 * `resourceRouter` gives every resource the same seven endpoints with
 * admin-only writes. Opening a hole in it for two tables would mean the
 * generic path has an exception, and exceptions in a generic path are how a
 * table becomes publicly writable by accident.
 */
export const intakeRouter: Router = Router();

const STATES = [
  "assam",
  "meghalaya",
  "arunachal-pradesh",
  "nagaland",
  "manipur",
  "mizoram",
  "tripura",
  "sikkim",
] as const;

/**
 * Caps on every string.
 *
 * Not validation of meaning — the Next.js app already checks that, and it
 * owns the wording the traveller sees. These are the limits that stop a
 * single request writing a megabyte into the office's inbox.
 */
const enquiryIn = z
  .object({
    name: z.string().min(1).max(200),
    email: z.string().email().max(320),
    phone: z.string().max(40).nullable().optional(),
    state: z.enum(STATES).nullable().optional(),
    month: z.string().max(40).nullable().optional(),
    partySize: z.number().int().positive().max(60).nullable().optional(),
    message: z.string().min(1).max(8000),
    source: z.string().max(40).default("contact"),
  })
  .strict();

intakeRouter.post(
  "/enquiries",
  asyncHandler(async (req, res) => {
    const input = parseOr400(enquiryIn, req.body);

    const [row] = await db
      .insert(t.enquiries)
      .values({
        name: input.name,
        email: input.email.trim().toLowerCase(),
        phone: input.phone ?? null,
        state: (input.state ?? null) as never,
        month: input.month ?? null,
        partySize: input.partySize ?? null,
        message: input.message,
        source: input.source,
      })
      .returning({ id: t.enquiries.id });

    /*
     * The id is returned and nothing else. The traveller's own copy of what
     * they wrote is in their browser; echoing the stored row back would make
     * this endpoint a way to confirm what was saved, which is of no use to
     * the form and of some use to somebody probing it.
     */
    res.status(201).json({ data: { id: row!.id } });
  }),
);

const tripIn = z
  .object({
    reference: z.string().min(1).max(40),
    state: z.enum(STATES),
    stateName: z.string().min(1).max(80),
    party: z.string().min(1).max(40),

    startDate: isoDate,
    endDate: isoDate,
    nights: z.number().int().positive().max(90),
    adults: z.number().int().positive().max(40),
    children: z.number().int().min(0).max(40).default(0),
    childAges: z.array(z.number().int().min(0).max(21).nullable()).default([]),

    leadName: z.string().min(1).max(200),
    leadEmail: z.string().email().max(320),
    leadPhone: z.string().min(3).max(40),
    companions: z.array(z.unknown()).max(40).default([]),
    travellerNotes: z.string().max(4000).nullable().optional(),

    selections: z.record(z.string(), z.unknown()).default({}),
    /** The quote as it was shown. See the note in `schema/commerce.ts`. */
    plan: z.record(z.string(), z.unknown()),

    total: rupees,
    deposit: rupees.default(0),
  })
  .strict();

intakeRouter.post(
  "/trip-requests",
  asyncHandler(async (req, res) => {
    const input = parseOr400(tripIn, req.body);

    const [row] = await db
      .insert(t.tripRequests)
      .values({
        reference: input.reference,
        /* Set when the web app forwarded a signed-in session; the account
           dashboard lists a traveller's trips by this. */
        userId: req.user?.id ?? null,
        state: input.state as never,
        stateName: input.stateName,
        party: input.party,
        startDate: input.startDate,
        endDate: input.endDate,
        nights: input.nights,
        adults: input.adults,
        children: input.children,
        childAges: input.childAges,
        leadName: input.leadName,
        leadEmail: input.leadEmail.trim().toLowerCase(),
        leadPhone: input.leadPhone,
        companions: input.companions,
        travellerNotes: input.travellerNotes ?? null,
        selections: input.selections,
        plan: input.plan,
        total: input.total,
        deposit: input.deposit,
      })
      .returning({
        id: t.tripRequests.id,
        reference: t.tripRequests.reference,
      });

    res.status(201).json({ data: row });
  }),
);
