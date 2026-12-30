"use server";

import { redirect } from "next/navigation";
import { apiFetch } from "@/lib/api";
import type { Availability, AwayReason } from "@/lib/fleet";

export type BookResult = { ok: false; error: string; field?: string } | null;

/**
 * Take a hire.
 *
 * ## Why this goes through the API and does not touch the database
 *
 * The availability rule and the quote live there, inside one transaction with
 * the fleet row locked. Writing the row from here would mean a second
 * implementation of "is this machine free", and the first time the two
 * disagreed the business would have promised the same bike to two people on
 * the same morning.
 *
 * ## Why the quote is not sent
 *
 * The form shows a price, and that price is *not* submitted. The API prices
 * the window itself from the bike's current rates. Accepting a total from the
 * browser would mean anybody could hire a Himalayan for one rupee by editing
 * a hidden field — and even without malice, a stale page open since a price
 * change would book at yesterday's rate.
 */
export async function bookRental(
  _prev: BookResult,
  formData: FormData,
): Promise<BookResult> {
  const bikeSlug = String(formData.get("bikeSlug") ?? "");

  /*
   * The form collects local date and time in two fields, because a single
   * `datetime-local` is a poor control on an Android browser. They are
   * combined here and stamped with India's offset: the business, the bikes
   * and the customers are all in one timezone, and asking a customer in
   * Guwahati which timezone they mean is a question with one answer.
   */
  const startsAt = instant(
    formData.get("startDate"),
    formData.get("startTime"),
  );
  const endsAt = instant(formData.get("endDate"), formData.get("endTime"));

  if (!startsAt) {
    return {
      ok: false,
      error: "Tell us when you want to collect it.",
      field: "startDate",
    };
  }
  if (!endsAt) {
    return {
      ok: false,
      error: "Tell us when you will bring it back.",
      field: "endDate",
    };
  }

  const body = {
    bikeSlug,
    startsAt,
    endsAt,
    pickupLocation: String(formData.get("pickupLocation") ?? "").trim(),
    dropLocation: cleaned(formData.get("dropLocation")),
    riderName: String(formData.get("riderName") ?? "").trim(),
    riderEmail: String(formData.get("riderEmail") ?? "").trim(),
    riderPhone: String(formData.get("riderPhone") ?? "").trim(),
    licenceNumber: cleaned(formData.get("licenceNumber")),
    riderNotes: cleaned(formData.get("riderNotes")),
  };

  const result = await apiFetch<{ reference: string }>("/rentals", {
    method: "POST",
    body: JSON.stringify(body),
  });

  if (!result.ok) {
    /*
     * The API's `details` map is keyed by field, so the first entry can mark
     * the box that is wrong rather than only printing a sentence at the top
     * of a form somebody then has to re-read.
     */
    const entries = Object.entries(result.error.details ?? {});
    const first = entries[0];
    return {
      ok: false,
      error: first ? first[1] : result.error.message,
      field: first ? formField(first[0]) : undefined,
    };
  }

  /*
   * Redirect rather than render a success state, so a refresh of the
   * confirmation does not re-post the form. `redirect` throws, so nothing
   * after this line runs.
   */
  redirect(`/booked/${result.data.reference}`);
}

/** `2027-03-05` + `09:00` -> `2027-03-05T09:00:00+05:30`. */
function instant(
  date: FormDataEntryValue | null,
  time: FormDataEntryValue | null,
): string | null {
  const d = typeof date === "string" ? date.trim() : "";
  const tRaw = typeof time === "string" ? time.trim() : "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return null;
  const t = /^\d{2}:\d{2}$/.test(tRaw) ? tRaw : "09:00";
  return `${d}T${t}:00+05:30`;
}

function cleaned(value: FormDataEntryValue | null): string | null {
  const text = typeof value === "string" ? value.trim() : "";
  return text === "" ? null : text;
}

/**
 * The API's field name mapped back to the form's.
 *
 * `startsAt` and `endsAt` are one field each to the API and two to the form,
 * so an error about the window marks the date box — which is the one somebody
 * will change.
 */
function formField(key: string): string {
  if (key === "startsAt") return "startDate";
  if (key === "endsAt") return "endDate";
  return key;
}

export type WindowCheck =
  | {
      ok: true;
      unitsAvailable: number;
      unitsTotal: number;
      days: number;
      total: number;
      deposit: number;
      nextFreeAt: string | null;
      reason: AwayReason | null;
    }
  | { ok: false; error: string };

const ISO_IST = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:00\+05:30$/;

/**
 * Is this bike free for this window, and what does it cost — asked while
 * somebody is still choosing dates, so the answer arrives before "Continue".
 *
 * A server action rather than a fetch from the browser, so the API does not
 * have to allow this site's origin and the request shape is checked here
 * first: a server action is a public endpoint like any other.
 */
export async function checkWindow(
  bikeSlug: string,
  startsAt: string,
  endsAt: string,
): Promise<WindowCheck> {
  if (
    !/^[a-z0-9-]{1,120}$/.test(bikeSlug) ||
    !ISO_IST.test(startsAt) ||
    !ISO_IST.test(endsAt)
  ) {
    return { ok: false, error: "Those dates are not valid." };
  }

  const params = new URLSearchParams({ startsAt, endsAt, bikeSlug });
  const result = await apiFetch<Availability[]>(
    `/rentals/availability?${params}`,
  );
  if (!result.ok) return { ok: false, error: result.error.message };

  const row = result.data[0];
  if (!row) return { ok: false, error: "That bike is not on hire just now." };

  return {
    ok: true,
    unitsAvailable: row.unitsAvailable,
    unitsTotal: row.unitsTotal,
    days: row.days,
    total: row.total,
    deposit: row.deposit,
    nextFreeAt: row.nextFreeAt ?? null,
    reason: row.reason ?? null,
  };
}
