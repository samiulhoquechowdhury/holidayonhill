import "server-only";

import { z } from "zod";
import { apiFetch } from "@/lib/api";

/**
 * Trip requests: a completed run through the planner, stored.
 *
 * ## What gets stored, and what does not
 *
 * The whole `TripPlan` goes into `plan` as JSON, prices included. That is not
 * laziness about modelling — it is the point. The itinerary is composed from
 * `src/content/*`, which is code that changes: a supplement edited in March
 * would otherwise rewrite what somebody was quoted in November. A business
 * has to be able to say what it actually offered, so the offer is kept as it
 * was made.
 *
 * `selections` is kept alongside it, even though `plan` already reflects the
 * choices, because the two answer different questions. `plan` is "what we
 * quoted"; `selections` is "which options they picked", which survives into a
 * rebuild if the office wants to re-run the same choices against new rates.
 *
 * ## The reference is the key people will actually use
 *
 * `reference` is the string the planner already shows the traveller and the
 * one they will read out on the phone. It is `unique`, so a resubmission of
 * the same plan collides rather than quietly creating a second row — see
 * `saveTrip`, which treats that collision as success.
 */

const travellerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().min(5).max(40),
});

export const tripSchema = z.object({
  reference: z.string().trim().min(3).max(40),
  state: z.string().trim().min(2).max(40),
  stateName: z.string().trim().min(2).max(80),
  party: z.string().trim().min(2).max(40),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  nights: z.number().int().positive().max(40),
  adults: z.number().int().positive().max(40),
  children: z.number().int().min(0).max(40),
  childAges: z.array(z.string().max(10)).max(40),
  lead: travellerSchema,
  companions: z.array(z.string().max(120)).max(40),
  notes: z.string().max(4000).optional().default(""),
  selections: z.record(z.string(), z.unknown()),
  plan: z.record(z.string(), z.unknown()),
  total: z.number().int().min(0),
  deposit: z.number().int().min(0),
});

export type TripInput = z.infer<typeof tripSchema>;

export type TripStatus =
  "new" | "in_progress" | "quoted" | "confirmed" | "lost" | "closed";

export type TripRow = {
  id: string;
  created_at: string;
  reference: string;
  state: string;
  state_name: string;
  party: string;
  start_date: string;
  end_date: string;
  nights: number;
  adults: number;
  children: number;
  child_ages: string[];
  lead_name: string;
  lead_email: string;
  lead_phone: string;
  companions: string[];
  traveller_notes: string | null;
  selections: Record<string, unknown>;
  plan: Record<string, unknown>;
  total: number;
  deposit: number;
  status: TripStatus;
  staff_notes: string | null;
  handled_at: string | null;
};

export type SaveTripResult =
  | { ok: true; reference: string }
  | { ok: false; reason: "invalid" | "unconfigured" | "failed" | "auth" };

/**
 * Store one completed itinerary.
 *
 * Validation stays here, where the planner's own shape is known; only the
 * storage moved. Everything crossing this boundary is re-validated against
 * `tripSchema` because the client produced it, which is exactly why it is
 * not trusted with it.
 */
export async function saveTrip(raw: unknown): Promise<SaveTripResult> {
  const parsed = tripSchema.safeParse(raw);
  if (!parsed.success) {
    console.error("[trips] rejected:", parsed.error.issues[0]?.message);
    return { ok: false, reason: "invalid" };
  }

  const v = parsed.data;

  /*
   * Posted to the API, not to Supabase.
   *
   * This wrote into a Supabase project that no longer exists, so every
   * itinerary sent from the planner went nowhere while the admin read
   * Postgres and showed an empty list. `asUser: false` because the traveller
   * has no session and must not need one — see `routes/intake.ts`.
   */
  const result = await apiFetch<{ reference: string }>("/trip-requests", {
    method: "POST",
    /* The signed-in traveller's session goes along, so the API files the
       trip under their account and it shows on their dashboard. */
    asUser: true,
    body: JSON.stringify({
      reference: v.reference,
      state: v.state,
      stateName: v.stateName,
      party: v.party,
      startDate: v.startDate,
      endDate: v.endDate,
      nights: v.nights,
      adults: v.adults,
      children: v.children,
      childAges: v.childAges,
      leadName: v.lead.name,
      leadEmail: v.lead.email,
      leadPhone: v.lead.phone,
      companions: v.companions,
      travellerNotes: v.notes || null,
      selections: v.selections,
      plan: v.plan,
      total: v.total,
      deposit: v.deposit,
    }),
  });

  if (!result.ok) {
    /*
     * A duplicate reference means this exact plan is already stored — a
     * double submit, or a reload of the send. The row the traveller cares
     * about exists, so this is success, not failure. The API reports it as
     * 409 `conflict`; it was Postgres's 23505 before.
     */
    if (result.status === 409) return { ok: true, reference: v.reference };

    console.error(
      "[trips] save failed:",
      result.error.code,
      result.error.message,
    );
    return {
      ok: false,
      reason:
        result.error.code === "api_unreachable" ? "unconfigured" : "failed",
    };
  }

  return { ok: true, reference: v.reference };
}

/*
 * `listTrips`, `setTripStatus` and `setTripNotes` were here and are gone.
 * They read and wrote Supabase for the old admin screen, which now reads the
 * API — and that is also where the office's status and notes changes go, so
 * they are audited. Two ways to change one row, only one of them recorded,
 * is not a choice worth keeping.
 */
