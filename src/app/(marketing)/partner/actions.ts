"use server";

import { saveEnquiry, type SaveResult } from "@/lib/enquiries";

/**
 * Somebody offering to work with us.
 *
 * ## Why this lands in `enquiries` and not a table of its own
 *
 * A partner offer is a message from a person that somebody has to read and
 * reply to, which is exactly what that table is and exactly how the office
 * already works. A `partners` table would be a second inbox — a second
 * screen to build, a second place to forget to look — for a row that carries
 * no more structure than this one does.
 *
 * `source: "partner"` is what keeps it findable. The admin inbox renders the
 * source as a chip and filters on it, so these do not disappear among trip
 * enquiries, and nobody answers a houseowner's offer with an itinerary.
 *
 * ## Why the kind and the place are written into the message
 *
 * Same reason `booking-actions.ts` gives: `enquiries` is a free-text table
 * the office reads as prose. Three new columns that only this form ever
 * writes would be three columns every other query has to ignore.
 *
 * ## Why it re-validates
 *
 * `"use server"` publishes this as an HTTP endpoint. The values arriving
 * here were produced by a browser we do not control, so `saveEnquiry` checks
 * them again on this side of the wire — the form's own checks are a
 * convenience for the person filling it in, not a guarantee.
 */
export type PartnerInput = {
  name: string;
  email: string;
  phone: string;
  /** Which kind of partner, as `PARTNER_KINDS` labels it. */
  kind: string;
  /** Where they are. A state name, or whatever they typed. */
  place: string;
  /** What they have, in their own words. */
  message: string;
};

export async function submitPartnerEnquiry(
  input: PartnerInput,
): Promise<SaveResult> {
  const lines = [
    "PARTNER ENQUIRY",
    "",
    `Offering  : ${input.kind || "not stated"}`,
    `Where     : ${input.place || "not stated"}`,
    "",
    input.message.trim(),
  ];

  return saveEnquiry({
    name: input.name,
    email: input.email,
    phone: input.phone,
    /*
     * `state` stays empty rather than taking `place`. That column is a
     * destination slug the office filters trips by; a free-typed town would
     * make a filter value nobody can select again. The place is in the
     * message, where a person reads it.
     */
    message: lines.join("\n"),
    source: "partner",
  });
}
