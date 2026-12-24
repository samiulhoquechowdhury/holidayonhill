import "server-only";

import { z } from "zod";
import { getDestinationBySlug } from "@/lib/content-db";
import { apiFetch } from "@/lib/api";

import type { StateSlug } from "@/content/types";

/**
 * Writing and reading enquiries. The only module that names these tables.
 *
 * Validation is here rather than in the form because the form is a
 * convenience and this is the boundary. A hand-made POST does not run
 * `ContactForm`'s checks, so anything that must be true about a row is
 * asserted on this side of the wire — the same rule `plan-actions.ts` already
 * states for the planner.
 */

export const enquirySchema = z.object({
  name: z.string().trim().min(2, "Tell us what to call you.").max(120),
  email: z.string().trim().email("We need an email to reply to.").max(254),
  phone: z.string().trim().max(40).optional().default(""),
  state: z.string().trim().max(40).optional().default(""),
  month: z.string().trim().max(40).optional().default(""),
  party: z.string().trim().max(10).optional().default(""),
  message: z
    .string()
    .trim()
    .min(
      20,
      "A couple of sentences at least — the more specific you are, the more useful our reply.",
    )
    .max(4000),

  /**
   * Which form this came from: `contact`, `booking-tour`, `booking-stay`,
   * `booking-event`, `expedition`, `partner`.
   *
   * It was hardcoded to "contact" at the insert, so every enquiry looked the
   * same in the office's inbox — including expedition bookings, where
   * somebody is waiting to pay. `enquiries.source` exists precisely so the
   * office can filter to those, and nothing was setting it.
   *
   * Constrained rather than free text: it ends up in a filter, and a typo
   * would create a category nobody can find again.
   */
  source: z
    .enum([
      "contact",
      "booking-tour",
      "booking-moto",
      "booking-stay",
      "booking-event",
      "expedition",
      /*
       * Somebody offering to work with us, not asking to travel. It shares
       * this table because the office works from one inbox, and it is a
       * distinct source so a houseowner's offer is not answered with a
       * holiday itinerary.
       */
      "partner",
    ])
    .optional()
    .default("contact"),
});

export type EnquiryInput = z.infer<typeof enquirySchema>;

export type EnquiryStatus = "new" | "in_progress" | "closed";

export type EnquiryRow = {
  id: string;
  created_at: string;
  name: string;
  email: string;
  phone: string | null;
  state: string | null;
  month: string | null;
  party_size: number | null;
  message: string;
  source: string;
  status: EnquiryStatus;
  staff_notes: string | null;
  handled_at: string | null;
};

export type SaveResult =
  | { ok: true }
  | { ok: false; reason: "invalid"; errors: Record<string, string> }
  | { ok: false; reason: "unconfigured" | "failed" }
  /* Booking forms only: nobody is signed in. See `requestBooking`. */
  | { ok: false; reason: "auth" };

/**
 * Store one enquiry.
 *
 * Returns a discriminated reason rather than throwing, because the three
 * failures mean different things to the person at the form: their input is
 * wrong and they can fix it, the site is misconfigured and they cannot, or
 * the database refused and they should try again. A single `false` would
 * force the form to guess.
 */
export async function saveEnquiry(raw: unknown): Promise<SaveResult> {
  const parsed = enquirySchema.safeParse(raw);
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "message");
      errors[key] ??= issue.message;
    }
    return { ok: false, reason: "invalid", errors };
  }

  const value = parsed.data;
  /*
   * An unknown state slug is dropped rather than rejected. It is an optional
   * qualifier on a message somebody has already written — refusing the whole
   * enquiry because a select was tampered with would lose a real customer to
   * stop a field that nothing depends on.
   */
  const state = (await getDestinationBySlug(value.state as StateSlug))
    ? value.state
    : null;

  const party = Number.parseInt(value.party, 10);

  /*
   * Posted to the API, not to Supabase.
   *
   * This wrote into a Supabase project that no longer exists — the URL in
   * `.env.local` is the placeholder from `.env.example` — so every contact
   * form submission since has gone nowhere, while the admin read Postgres
   * and showed an empty inbox. The two halves of the system were pointed at
   * different databases, one of them imaginary.
   *
   * `asUser: false` because the sender is a member of the public with no
   * session; the endpoint is deliberately open. See `routes/intake.ts`.
   */
  const result = await apiFetch("/enquiries", {
    method: "POST",
    asUser: false,
    body: JSON.stringify({
      name: value.name,
      email: value.email,
      phone: value.phone || null,
      state,
      month: value.month || null,
      partySize: Number.isFinite(party) && party > 0 ? party : null,
      message: value.message,
      source: value.source,
    }),
  });

  if (!result.ok) {
    console.error(
      "[enquiries] save failed:",
      result.error.code,
      result.error.message,
    );
    /*
     * `unconfigured` is kept for the one case it still describes: the API
     * being unreachable means nothing can be stored, and the form says so
     * rather than claiming it sent something.
     */
    return {
      ok: false,
      reason:
        result.error.code === "api_unreachable" ? "unconfigured" : "failed",
    };
  }

  return { ok: true };
}

/*
 * `listEnquiries`, `setEnquiryStatus` and `setEnquiryNotes` were here and are
 * gone. They read and wrote Supabase for the old admin screens; those screens
 * now read the API, which is also where the office's status and notes changes
 * go. Keeping Supabase versions beside them would be two ways to change one
 * row, and only one of them audited.
 */
