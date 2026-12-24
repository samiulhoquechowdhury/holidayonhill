"use server";

import { auth } from "@/auth";
import { saveEnquiry, type SaveResult } from "@/lib/enquiries";
import { formatINR } from "@/lib/currency";

/**
 * A request to book a tour, a homestay or event tickets.
 *
 * ## Why this exists at all
 *
 * `BookingWidget`, `StayBookingWidget` and `TicketPicker` all ended in
 * `router.push("/checkout?…")`, and `/checkout` is not a route in this
 * application. It returned 404 in production. A traveller who chose a date,
 * set a party size, watched the price add up and pressed **Book** landed on
 * an error page — on the one path that makes the business money.
 *
 * ## Why an enquiry and not a checkout
 *
 * Building `/checkout` means a payment provider, and there is not one. The
 * expedition flow hit the same wall and resolved it the same way: write the
 * request into `enquiries`, which is real — the table exists, the office
 * reads it every morning, and a human confirms. For these products that is
 * also what actually happens. Seats, room allocation and the ILP for
 * Arunachal are not things a form can settle.
 *
 * So the promise on the button is one the business can keep. "Request to
 * book" and "we will confirm within a day" are true; "Continue to booking"
 * leading to a 404 was not.
 *
 * ## Why the details go into the message
 *
 * `enquiries` is a free-text table by design and the office reads it as
 * prose. A column per booking field would be six migrations that only this
 * form ever writes, and the office would still read the prose. The structure
 * is in the formatting, not in the schema.
 *
 * Everything crossing this boundary is re-validated in `saveEnquiry`: the
 * client produced these values, which is exactly why they are not trusted
 * with them.
 */

export type BookingRequestInput = {
  name: string;
  email: string;
  phone: string;
  notes: string;

  /** What is being asked for. */
  kind: "tour" | "moto" | "stay" | "event";
  title: string;
  slug: string;

  /** When. For a stay this is the check-in. */
  date: string;
  /** Set for a tour, where the departure has a fixed end. */
  endDate?: string;
  /** Set for a stay. */
  nights?: number;

  /** How many people, or how many tickets. */
  pax: number;
  /** A room name, or a ticket tier. */
  option?: string;

  /**
   * Whole rupees, as the widget showed it.
   *
   * Absent where nothing was shown. Motorcycle expeditions are quoted on
   * reply — the bike, the pillion places and the permits all move the
   * figure — so there is no number the traveller saw, and inventing one for
   * this record would put a price in the office's inbox that nobody offered.
   */
  total?: number;
};

const HEADING: Record<BookingRequestInput["kind"], string> = {
  tour: "TOUR BOOKING REQUEST",
  moto: "EXPEDITION BOOKING REQUEST",
  stay: "HOMESTAY BOOKING REQUEST",
  event: "EVENT TICKET REQUEST",
};

export async function requestBooking(
  input: BookingRequestInput,
): Promise<SaveResult> {
  /* Booking needs an account. The dialog checks first and sends the person
     to sign in; this is the check that holds when the action is posted
     without the dialog. */
  if (!(await auth())?.user) return { ok: false, reason: "auth" };

  const lines: string[] = [HEADING[input.kind], ""];

  const pair = (label: string, value: string) =>
    `${label.padEnd(11)}: ${value}`;

  lines.push(pair(labelFor(input.kind), `${input.title} (${input.slug})`));

  if (input.kind === "stay") {
    lines.push(pair("Check in", input.date));
    if (input.nights) {
      lines.push(
        pair(
          "Nights",
          `${input.nights} ${input.nights === 1 ? "night" : "nights"}`,
        ),
      );
    }
    if (input.option) lines.push(pair("Room", input.option));
    lines.push(pair("Guests", String(input.pax)));
  } else if (input.kind === "event") {
    lines.push(pair("Date", input.date));
    if (input.option) lines.push(pair("Tier", input.option));
    lines.push(pair("Tickets", String(input.pax)));
  } else {
    lines.push(pair("Departs", input.date));
    if (input.endDate) lines.push(pair("Returns", input.endDate));
    lines.push(pair("Travellers", String(input.pax)));
  }

  /*
   * "as shown" is not a flourish. The quote was computed in the browser from
   * content the office can now edit in the admin; recording what the
   * traveller actually saw means a later price change cannot quietly rewrite
   * what they believe they were offered.
   */
  lines.push(
    input.total === undefined
      ? pair("Price", "to be quoted — no figure was shown to them")
      : pair("Quoted", `${formatINR(input.total)} total, as shown to them`),
  );
  lines.push("");
  lines.push(
    input.notes.trim() ? `Their note : ${input.notes.trim()}` : "No note left.",
  );

  return saveEnquiry({
    name: input.name,
    email: input.email,
    phone: input.phone,
    message: lines.join("\n"),
    /*
     * Distinguishable from a contact-form message without a migration, so the
     * office can filter the inbox down to things somebody is waiting to pay
     * for. `enquiries.source` exists for exactly this.
     */
    source: `booking-${input.kind}`,
  });
}

function labelFor(kind: BookingRequestInput["kind"]): string {
  if (kind === "stay") return "House";
  if (kind === "event") return "Event";
  if (kind === "moto") return "Expedition";
  return "Tour";
}
