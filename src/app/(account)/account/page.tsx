import type { Metadata } from "next";
import Link from "next/link";
import { AccountHead } from "@/components/account/AccountHead";
import { ButtonLink } from "@/components/primitives/Button";
import { Chip } from "@/components/primitives/Chip";
import { apiFetch } from "@/lib/api";
import type { AccountPayload } from "@/lib/account";
import { formatINR } from "@/lib/currency";
import { formatRange, relativeToNow } from "@/lib/date";

export const metadata: Metadata = {
  title: "Your account",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

/**
 * The account dashboard.
 *
 * What a traveller opens this for, in the order they want it: what is
 * coming up next, what they have sent us and where it stands, what is still
 * to pay, and their permits. No hero — the sidebar already says whose
 * account this is, and the first screen is the answer, not a welcome.
 *
 * Every number is the traveller's own, from `GET /account`. Nothing here is
 * a placeholder: a section with nothing in it says so and offers the step
 * that would fill it.
 */
export default async function AccountPage() {
  const result = await apiFetch<AccountPayload>("/account");

  if (!result.ok) {
    return (
      <>
        <AccountHead title="Your account" />
        <p
          role="alert"
          className="mt-10 rounded-[var(--radius-card)] border border-clay bg-sand p-6 text-16"
        >
          {result.error.message} Nothing is lost — your bookings are safe. Try
          again in a moment, or{" "}
          <Link href="/contact" className="underline underline-offset-4">
            ask the office
          </Link>
          .
        </p>
      </>
    );
  }

  const { profile, upcomingBookings, pastBookings, permits } = result.data;
  const trips = result.data.trips ?? [];
  const next = upcomingBookings[0];

  /* What is still owed on trips that have not happened yet. */
  const owed = upcomingBookings.reduce(
    (sum, b) => sum + Math.max(b.total - b.amountPaid, 0),
    0,
  );
  const openTrips = trips.filter(
    (t) => t.status !== "lost" && t.status !== "closed",
  );
  const pendingPermits = permits.filter(
    (p) => p.status === "draft" || p.status === "submitted",
  ).length;

  const hasAnything =
    upcomingBookings.length +
      pastBookings.length +
      permits.length +
      trips.length >
    0;

  const greeting = profile.name ? `Hello, ${firstName(profile.name)}` : "Hello";

  return (
    <>
      <AccountHead
        title={greeting}
        intro={
          hasAnything
            ? "Your trips, bookings and permits, in one place."
            : "Your account is ready. Here is where your trips will live."
        }
        action={
          <ButtonLink href="/destinations#plan" variant="primary">
            Plan a trip
          </ButtonLink>
        }
      />

      {!profile.phone ? (
        <p className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-card)] bg-shell px-5 py-4 text-16 text-ink-soft">
          Add your mobile number, so the office can reach you about a trip.
          <Link
            href="/account/details"
            className="text-ink underline underline-offset-4"
          >
            Add it
          </Link>
        </p>
      ) : null}

      {!hasAnything ? (
        <EmptyDashboard />
      ) : (
        <>
          {/* --- At a glance ---------------------------------------- */}
          <dl className="mt-10 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat
              label="Upcoming trips"
              value={String(upcomingBookings.length)}
              href="/account/bookings"
            />
            <Stat
              label="Itineraries"
              value={String(openTrips.length)}
              note={openTrips.length > 0 ? "awaiting the office" : undefined}
              href="/account/trips"
            />
            <Stat
              label="Still to pay"
              value={owed > 0 ? formatINR(owed) : "₹0"}
              href="/account/bookings"
            />
            <Stat
              label="Permits"
              value={String(permits.length)}
              note={
                pendingPermits > 0 ? `${pendingPermits} in progress` : undefined
              }
              href="/account/permits"
            />
          </dl>

          {/* --- Next departure -------------------------------------- */}
          {next ? (
            <section className="mt-10 rounded-[var(--radius-card)] bg-night p-7 text-night-text sm:p-9">
              <p className="u-label text-night-text-soft">
                Next departure · {relativeToNow(next.startDate)}
              </p>
              <h2 className="mt-4 font-display text-36 lg:text-48">
                {next.title}
              </h2>
              <p className="u-num mt-3 text-18 text-night-text-soft">
                {formatRange(next.startDate, next.endDate)} · {next.travellers}{" "}
                {next.travellers === 1 ? "traveller" : "travellers"} ·{" "}
                {next.reference}
              </p>
              <Link
                href="/account/bookings"
                className="mt-7 inline-flex min-h-12 items-center rounded-full bg-paper px-7 text-16 text-ink transition-opacity hover:opacity-90"
              >
                See the booking
              </Link>
            </section>
          ) : null}

          {/* --- Itineraries and bookings ---------------------------- */}
          <div className="mt-10 grid gap-6 xl:grid-cols-2">
            <Panel
              title="Recent itineraries"
              href="/account/trips"
              empty={
                <>
                  Nothing sent from the planner yet.{" "}
                  <Link
                    href="/destinations#plan"
                    className="text-ink underline underline-offset-4"
                  >
                    Plan a trip
                  </Link>
                  .
                </>
              }
            >
              {trips.slice(0, 3).map((trip) => (
                <Row
                  key={trip.id}
                  title={`${trip.nights} nights in ${trip.stateName}`}
                  meta={`${formatRange(trip.startDate, trip.endDate)} · ${trip.reference}`}
                  chip={TRIP_STATUS[trip.status]}
                />
              ))}
            </Panel>

            <Panel
              title="Upcoming bookings"
              href="/account/bookings"
              empty="No confirmed bookings coming up. A confirmed itinerary appears here."
            >
              {upcomingBookings.slice(0, 3).map((booking) => (
                <Row
                  key={booking.id}
                  title={booking.title}
                  meta={`${formatRange(booking.startDate, booking.endDate)} · ${booking.reference}`}
                  chip={
                    booking.total - booking.amountPaid > 0
                      ? { label: "Balance due", tone: "clay" }
                      : { label: "Paid", tone: "sage" }
                  }
                />
              ))}
            </Panel>
          </div>
        </>
      )}
    </>
  );
}

const TRIP_STATUS: Record<
  NonNullable<AccountPayload["trips"]>[number]["status"],
  { label: string; tone: "sage" | "clay" | "neutral" }
> = {
  new: { label: "Received", tone: "clay" },
  in_progress: { label: "Being planned", tone: "clay" },
  quoted: { label: "Quote sent", tone: "sage" },
  confirmed: { label: "Confirmed", tone: "sage" },
  lost: { label: "Closed", tone: "neutral" },
  closed: { label: "Closed", tone: "neutral" },
};

function EmptyDashboard() {
  const steps = [
    {
      href: "/destinations#plan",
      title: "Plan a trip",
      copy: "Pick a state and your dates; the planner drafts and prices the days.",
    },
    {
      href: "/homestays",
      title: "Find a homestay",
      copy: "Houses run by the families who live in them.",
    },
    {
      href: "/ilp",
      title: "Get a permit",
      copy: "Inner Line Permits, applied for at no charge.",
    },
  ];
  return (
    <section className="mt-10">
      <h2 className="text-22">Where to start</h2>
      <ul className="mt-5 grid gap-3 md:grid-cols-3">
        {steps.map((step) => (
          <li key={step.href}>
            <Link
              href={step.href}
              className="flex h-full flex-col rounded-[var(--radius-card)] border border-[var(--ink-hairline)] p-6 transition-colors duration-[var(--dur-micro)] ease-brand hover:border-[var(--ink-hairline-strong)] hover:bg-shell"
            >
              <span className="font-display text-22">{step.title}</span>
              <span className="mt-2 text-14 text-ink-soft">{step.copy}</span>
              <span aria-hidden="true" className="mt-6 text-ink-faint">
                →
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Stat({
  label,
  value,
  note,
  href,
}: {
  label: string;
  value: string;
  note?: string;
  href: string;
}) {
  return (
    <div>
      <Link
        href={href}
        className="flex h-full flex-col rounded-[var(--radius-card)] border border-[var(--ink-hairline)] p-5 transition-colors duration-[var(--dur-micro)] ease-brand hover:border-[var(--ink-hairline-strong)] hover:bg-shell"
      >
        <dt className="u-label text-ink-faint">{label}</dt>
        <dd className="u-num mt-3 font-display text-36 leading-none">
          {value}
        </dd>
        {note ? <dd className="mt-2 text-14 text-ink-soft">{note}</dd> : null}
      </Link>
    </div>
  );
}

function Panel({
  title,
  href,
  empty,
  children,
}: {
  title: string;
  href: string;
  empty: React.ReactNode;
  children: React.ReactNode;
}) {
  const items = Array.isArray(children) ? children.filter(Boolean) : children;
  const isEmpty = Array.isArray(items) && items.length === 0;
  return (
    <section className="rounded-[var(--radius-card)] border border-[var(--ink-hairline)] p-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-22">{title}</h2>
        <Link
          href={href}
          className="text-14 text-ink-soft underline underline-offset-4 hover:text-ink"
        >
          See all
        </Link>
      </div>
      {isEmpty ? (
        <p className="mt-5 text-16 text-ink-soft">{empty}</p>
      ) : (
        <ul className="mt-4 divide-y divide-[var(--ink-hairline)]">{items}</ul>
      )}
    </section>
  );
}

function Row({
  title,
  meta,
  chip,
}: {
  title: string;
  meta: string;
  chip: { label: string; tone: "sage" | "clay" | "neutral" };
}) {
  return (
    <li className="flex items-center justify-between gap-4 py-4">
      <span className="min-w-0">
        <span className="block truncate text-16 text-ink">{title}</span>
        <span className="u-num mt-1 block truncate text-14 text-ink-faint">
          {meta}
        </span>
      </span>
      <Chip tone={chip.tone}>{chip.label}</Chip>
    </li>
  );
}

/** The part of a name to greet somebody by. Only ever used for a greeting. */
function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}
