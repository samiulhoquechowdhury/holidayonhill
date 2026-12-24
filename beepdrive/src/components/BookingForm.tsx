"use client";

import { useActionState, useMemo, useState } from "react";
import { istToday } from "@/lib/dates";
import { useFormStatus } from "react-dom";
import { bookRental, type BookResult } from "@/app/book-actions";
import { rupees, type Bike } from "@/lib/fleet";
import { site } from "@/config/site";

/**
 * Hiring one bike.
 *
 * ## The quote is shown and not submitted
 *
 * The figure under the dates is worked out in the browser so it updates as
 * somebody changes them, using the same day-count rule the server uses. It is
 * **not** sent with the form: the API prices the window itself. A total
 * accepted from a browser is a total anybody can edit.
 *
 * The two can only disagree if the office changes a rate while this page is
 * open, which is exactly the case where the server's figure is the right one.
 * The copy under the total says the price is confirmed when we confirm the
 * booking, so the number is a guide rather than a promise.
 *
 * ## It works without JavaScript
 *
 * A plain `<form action={…}>` posting to a server action. `useActionState`
 * adds the inline error and the live quote; neither is what makes it submit.
 * Without a bundle somebody still books and still sees an error, as a
 * reloaded page — they just do not see the running total.
 */
export function BookingForm({
  bike,
  initial,
}: {
  bike: Bike;
  /** Dates carried over from a search, already checked by `parseRange`. */
  initial?: { from: string; to: string } | null;
}) {
  const [state, formAction] = useActionState<BookResult, FormData>(
    bookRental,
    null,
  );

  /*
   * Today in India, not today in UTC.
   *
   * This runs on the server too, and Railway's containers are UTC: between
   * midnight and half past five in the morning in Guwahati, `toISOString()`
   * still says yesterday, and `min` would let somebody pick a collection
   * date that has already gone. Shifting by the offset before taking the
   * date gives the same answer on both sides, so hydration still matches.
   */
  const today = istToday();
  const [startDate, setStartDate] = useState(initial?.from ?? today);
  const [startTime, setStartTime] = useState("09:00");
  const [endDate, setEndDate] = useState(initial?.to ?? today);
  const [endTime, setEndTime] = useState("18:00");

  /*
   * The same rule as `chargedDays` on the server: any part of a day is a
   * whole day, because the rest of that day cannot be sold to anybody else.
   */
  const days = useMemo(() => {
    const from = new Date(`${startDate}T${startTime}:00+05:30`).getTime();
    const to = new Date(`${endDate}T${endTime}:00+05:30`).getTime();
    if (!Number.isFinite(from) || !Number.isFinite(to) || to <= from)
      return null;
    const hours = (to - from) / 3_600_000;
    if (hours < 4) return null;
    return Math.max(1, Math.ceil(hours / 24));
  }, [startDate, startTime, endDate, endTime]);

  const total = days === null ? null : estimate(bike, days);

  return (
    <form action={formAction} className="grid gap-5">
      <input type="hidden" name="bikeSlug" value={bike.slug} />

      <fieldset className="grid gap-4">
        <legend className="text-15 font-semibold">When do you want it?</legend>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Collect on"
            htmlFor="startDate"
            invalid={state?.field === "startDate"}
          >
            <input
              id="startDate"
              name="startDate"
              type="date"
              required
              min={today}
              value={startDate}
              onChange={(e) => setStartDate(e.currentTarget.value)}
              className={box}
            />
          </Field>
          <Field label="At" htmlFor="startTime">
            <input
              id="startTime"
              name="startTime"
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.currentTarget.value)}
              className={box}
            />
          </Field>
          <Field
            label="Bring back on"
            htmlFor="endDate"
            invalid={state?.field === "endDate"}
          >
            <input
              id="endDate"
              name="endDate"
              type="date"
              required
              min={startDate}
              value={endDate}
              onChange={(e) => setEndDate(e.currentTarget.value)}
              className={box}
            />
          </Field>
          <Field label="By" htmlFor="endTime">
            <input
              id="endTime"
              name="endTime"
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.currentTarget.value)}
              className={box}
            />
          </Field>
        </div>

        {/* The running total. Absent rather than wrong when the dates do not
            yet make a hire. */}
        <div
          aria-live="polite"
          className="rounded-[var(--radius-input)] bg-[var(--color-beep-wash)] px-4 py-3"
        >
          {days === null || total === null ? (
            <p className="text-14 text-ink-soft">
              Pick a collection and a return at least four hours apart and we
              will work out the price.
            </p>
          ) : (
            <>
              <p className="text-14">
                <span className="tnum text-22 font-semibold">
                  {rupees(total)}
                </span>{" "}
                for {days} {days === 1 ? "day" : "days"}
                <span className="text-ink-soft">
                  {" "}
                  · plus {rupees(bike.deposit)} deposit, refundable
                </span>
              </p>
              <p className="mt-1 text-12 text-ink-soft">
                A guide, from today&rsquo;s rates. We confirm the price when we
                confirm the booking.
              </p>
            </>
          )}
        </div>
      </fieldset>

      <fieldset className="grid gap-4">
        <legend className="text-15 font-semibold">
          Where shall we bring it?
        </legend>
        <Field
          label="Pickup address"
          htmlFor="pickupLocation"
          hint={`Anywhere in ${site.city}, your hotel, or the airport terminal.`}
          invalid={state?.field === "pickupLocation"}
        >
          <input
            id="pickupLocation"
            name="pickupLocation"
            required
            placeholder="Hotel name, or an address in Guwahati"
            className={box}
          />
        </Field>
        <Field
          label="Drop-off, if somewhere else"
          htmlFor="dropLocation"
          hint="Leave empty and we will collect it from where we dropped it."
        >
          <input id="dropLocation" name="dropLocation" className={box} />
        </Field>
      </fieldset>

      <fieldset className="grid gap-4">
        <legend className="text-15 font-semibold">And who are you?</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Your name"
            htmlFor="riderName"
            invalid={state?.field === "riderName"}
          >
            <input
              id="riderName"
              name="riderName"
              required
              autoComplete="name"
              className={box}
            />
          </Field>
          <Field
            label="Phone"
            htmlFor="riderPhone"
            invalid={state?.field === "riderPhone"}
          >
            <input
              id="riderPhone"
              name="riderPhone"
              type="tel"
              required
              autoComplete="tel"
              placeholder="+91"
              className={box}
            />
          </Field>
        </div>
        <Field
          label="Email"
          htmlFor="riderEmail"
          invalid={state?.field === "riderEmail"}
        >
          <input
            id="riderEmail"
            name="riderEmail"
            type="email"
            required
            autoComplete="email"
            className={box}
          />
        </Field>
        <Field
          label="Driving licence number"
          htmlFor="licenceNumber"
          hint={`Optional now — we check the licence itself when you collect. You must be at least ${bike.minimumAge}.`}
          invalid={state?.field === "licenceNumber"}
        >
          <input id="licenceNumber" name="licenceNumber" className={box} />
        </Field>
        <Field label="Anything we should know?" htmlFor="riderNotes">
          <textarea
            id="riderNotes"
            name="riderNotes"
            rows={3}
            className={box}
          />
        </Field>
      </fieldset>

      {state && !state.ok ? (
        <p
          role="alert"
          className="rounded-[var(--radius-input)] border border-[var(--color-flag)] bg-[var(--color-flag-wash)] px-4 py-3 text-14"
        >
          {state.error}
        </p>
      ) : null}

      <div>
        <Submit />
        <p className="mt-3 text-12 text-ink-soft">
          Booking holds the bike. Nothing is charged online — you pay us on
          collection, with the deposit, and get the deposit back when the bike
          comes home.
        </p>
      </div>
    </form>
  );
}

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="press hover:bg-bone w-full rounded-full bg-[var(--color-beep)] px-7 py-3.5 text-16 font-semibold text-night shadow-[0_0_34px_-8px_var(--color-beep)] disabled:opacity-60 sm:w-auto"
    >
      {pending ? "Holding it for you…" : "Book this bike"}
    </button>
  );
}

const box =
  "text-15 mt-1.5 w-full rounded-[var(--radius-input)] border border-line bg-paper px-3 py-2.5 text-ink";

function Field({
  label,
  htmlFor,
  hint,
  invalid,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  invalid?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={
        invalid
          ? "[&_input]:border-[var(--color-flag)] [&_textarea]:border-[var(--color-flag)]"
          : ""
      }
    >
      <label htmlFor={htmlFor} className="block text-14 font-medium">
        {label}
      </label>
      {children}
      {hint ? (
        <span className="mt-1 block text-12 text-ink-soft">{hint}</span>
      ) : null}
    </div>
  );
}

/**
 * The browser's copy of the pricing rule.
 *
 * A cut-down version of the server's dynamic program: enough to show a
 * running total, and deliberately not the authority. If the two ever
 * disagree the server wins, because it is the one that writes the row.
 */
function estimate(bike: Bike, days: number): number {
  const horizon = days + 30;
  const cost: number[] = new Array(horizon + 1).fill(Number.POSITIVE_INFINITY);
  cost[0] = 0;

  for (let d = 1; d <= horizon; d += 1) {
    let best = cost[d - 1]! + bike.pricePerDay;
    if (bike.pricePerWeek !== null) {
      best = Math.min(best, cost[Math.max(0, d - 7)]! + bike.pricePerWeek);
    }
    if (bike.pricePerMonth !== null) {
      best = Math.min(best, cost[Math.max(0, d - 30)]! + bike.pricePerMonth);
    }
    cost[d] = best;
  }

  let cheapest = cost[days]!;
  for (let d = days; d <= horizon; d += 1)
    cheapest = Math.min(cheapest, cost[d]!);
  return cheapest;
}
