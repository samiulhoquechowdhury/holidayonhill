import type { Metadata } from "next";
import Link from "next/link";
import { AccountHead } from "@/components/account/AccountHead";
import { Chip } from "@/components/primitives/Chip";
import { ButtonLink } from "@/components/primitives/Button";
import { apiFetch } from "@/lib/api";
import { formatINR } from "@/lib/currency";
import { formatMedium, formatRange } from "@/lib/date";
import type { AccountPayload, AccountTrip } from "@/lib/account";

export const metadata: Metadata = {
  title: "My itineraries",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

/** Where the office has got to with a trip, in the traveller's words. */
const STATUS: Record<
  AccountTrip["status"],
  { label: string; tone: "sage" | "clay" | "ember" | "neutral"; note: string }
> = {
  new: {
    label: "Received",
    tone: "clay",
    note: "We have it. Someone who knows the route will be in touch within a working day.",
  },
  in_progress: {
    label: "Being planned",
    tone: "clay",
    note: "We are checking stays and drivers against your dates.",
  },
  quoted: {
    label: "Quote sent",
    tone: "sage",
    note: "Your confirmed price is in your inbox.",
  },
  confirmed: {
    label: "Confirmed",
    tone: "sage",
    note: "Booked. It appears under Bookings with what is paid and what is due.",
  },
  lost: {
    label: "Closed",
    tone: "neutral",
    note: "This one did not go ahead.",
  },
  closed: { label: "Closed", tone: "neutral", note: "This one is closed." },
};

/**
 * Every itinerary sent from the planner while signed in.
 *
 * A sent itinerary is a request, not yet a booking: the office confirms
 * availability and the price, and a confirmed trip then shows under
 * Bookings. Listed newest first, with where each one stands.
 */
export default async function TripsPage() {
  const result = await apiFetch<AccountPayload>("/account");
  const trips = result.ok ? (result.data.trips ?? []) : [];

  return (
    <>
      <AccountHead
        title="Itineraries"
        intro="Trips you have planned and sent to us, and where each one stands."
        action={
          <ButtonLink href="/destinations#plan" variant="primary">
            Plan a trip
          </ButtonLink>
        }
      />

      <div className="mt-10">
        {!result.ok ? (
          <p
            role="alert"
            className="rounded-[var(--radius-card)] border border-clay bg-sand p-6 text-16"
          >
            {result.error.message} Nothing is lost. Try again shortly, or{" "}
            <Link href="/contact" className="underline underline-offset-4">
              ask the office
            </Link>
            .
          </p>
        ) : trips.length === 0 ? (
          <div className="rounded-[var(--radius-card)] border border-dashed border-[var(--ink-hairline-strong)] p-8 text-center sm:p-12">
            <h2 className="font-display text-28">No itineraries yet</h2>
            <p className="mx-auto mt-3 max-w-md text-16 text-ink-soft">
              Pick a state and your dates, and the planner drafts the days and
              prices them. Send it, and it is kept here.
            </p>
            <ButtonLink
              href="/destinations#plan"
              variant="primary"
              className="mt-7"
            >
              Start planning
            </ButtonLink>
          </div>
        ) : (
          <ul className="grid gap-4">
            {trips.map((trip) => (
              <li key={trip.id}>
                <TripCard trip={trip} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

function TripCard({ trip }: { trip: AccountTrip }) {
  const status = STATUS[trip.status];
  const people = trip.adults + trip.children;
  return (
    <article className="rounded-[var(--radius-card)] border border-[var(--ink-hairline)] bg-paper p-6 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="u-label u-num text-ink-faint">{trip.reference}</p>
          <h2 className="mt-2 font-display text-28">
            {trip.nights} nights in {trip.stateName}
          </h2>
        </div>
        <Chip tone={status.tone}>{status.label}</Chip>
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-x-8 gap-y-4 sm:grid-cols-4">
        <Fact label="Dates" value={formatRange(trip.startDate, trip.endDate)} />
        <Fact
          label="Travellers"
          value={`${people} ${people === 1 ? "person" : "people"}`}
        />
        <Fact label="Estimated total" value={formatINR(trip.total)} />
        <Fact label="Sent" value={formatMedium(trip.createdAt.slice(0, 10))} />
      </dl>

      <p className="mt-6 border-t border-[var(--ink-hairline)] pt-4 text-14 text-ink-soft">
        {status.note}
      </p>
    </article>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="u-label text-ink-faint">{label}</dt>
      <dd className="u-num mt-1.5 text-16 text-ink">{value}</dd>
    </div>
  );
}
