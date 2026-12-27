import type { Metadata } from "next";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { cn } from "@/lib/cn";
import { PageHeading, StatCard, LoadError } from "@/components/admin/Shell";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import {
  takeBikeOffRoad,
  releaseBikeHold,
  moveBikeHoldReturn,
} from "../../office-actions";

export const metadata: Metadata = {
  title: "BeepDrive availability",
  robots: { index: false, follow: false, nocache: true },
};

/* Read fresh on every load: this is the screen keys are handed out against. */
export const dynamic = "force-dynamic";

type Reason = "booked" | "service" | "repair" | "reserved" | "other";

type BoardRental = {
  reference: string;
  riderName: string;
  riderPhone: string;
  startsAt: string;
  endsAt: string;
  status: string;
  overdue?: boolean;
};

type Hold = {
  id: string;
  units: number;
  reason: Exclude<Reason, "booked">;
  note: string | null;
  startsAt: string;
  endsAt: string | null;
};

type BoardBike = {
  id: string;
  slug: string;
  name: string;
  status: "draft" | "published" | "archived";
  unitsTotal: number;
  unitsFree: number;
  nextFreeAt: string | null;
  reason: Reason | null;
  out: BoardRental[];
  upcoming: BoardRental[];
  holds: Hold[];
  days: { date: string; taken: number }[];
  overbooked: number;
};

const REASONS: { value: Exclude<Reason, "booked">; label: string }[] = [
  { value: "service", label: "In for service" },
  { value: "repair", label: "Being repaired" },
  { value: "reserved", label: "Kept back for someone" },
  { value: "other", label: "Other" },
];

function reasonLabel(reason: Reason): string {
  if (reason === "booked") return "Booked";
  return REASONS.find((r) => r.value === reason)?.label ?? reason;
}

/**
 * Which bike is where, and when each one is free.
 *
 * ## What this screen is for
 *
 * The rentals list answers "what has been booked". This answers the question
 * the office is asked on the phone: "have you got a Classic for Saturday?" —
 * and the one it has to act on: a bike has gone into the workshop, so take it
 * off the website until it is back.
 *
 * Taking a bike off the road is a hold with a window, not a switch. It counts
 * against the fleet exactly as a rental does, so the website stops offering
 * it for those dates and tells customers when it is back, without anybody
 * having to remember to switch it on again.
 */
export default async function AvailabilityPage() {
  const result = await apiFetch<BoardBike[]>("/rentals/board");

  if (!result.ok) {
    return (
      <>
        <PageHeading title="BeepDrive availability" />
        <LoadError
          what="the fleet board"
          message={result.error.message}
          details={result.error.details}
        />
      </>
    );
  }

  const bikes = result.data;
  const units = bikes.reduce((n, b) => n + b.unitsTotal, 0);
  const free = bikes.reduce((n, b) => n + b.unitsFree, 0);
  const out = bikes.reduce((n, b) => n + b.out.length, 0);
  const overdue = bikes.reduce(
    (n, b) => n + b.out.filter((r) => r.overdue).length,
    0,
  );
  const offRoad = bikes.reduce(
    (n, b) =>
      n +
      b.holds
        .filter((h) => new Date(h.startsAt) <= new Date())
        .reduce((m, h) => m + h.units, 0),
    0,
  );

  return (
    <>
      <PageHeading
        title="BeepDrive availability"
        intro="Every bike, what is out, what is coming, and what is off the road. Customers see the same answer on beepdrive.in."
        count={`${bikes.length} models · ${units} machines`}
      >
        <Link
          href="/admin/rentals"
          className="text-13 rounded-md border border-[var(--office-line-strong)] px-3 py-1.5 text-[var(--office-muted)] hover:text-[var(--office-text)]"
        >
          All rentals
        </Link>
      </PageHeading>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Free right now"
          value={`${free}`}
          hint={`of ${units} machines`}
          icon="check"
        />
        <StatCard
          label="Out with riders"
          value={`${out}`}
          hint="Keys handed over"
          icon="bike"
        />
        <StatCard
          label="Off the road"
          value={`${offRoad}`}
          hint="Service, repair or kept back"
          icon="archive"
        />
        <StatCard
          label="Overdue back"
          value={`${overdue}`}
          hint="Past their return time"
          icon="alert"
          tone="attention"
        />
      </div>

      <Legend />

      <div className="mt-4 grid gap-4">
        {bikes.length === 0 ? (
          <p className="rounded-lg border border-[var(--office-line)] bg-[var(--office-surface)] px-5 py-8 text-center text-14 text-[var(--office-muted)]">
            No bikes yet. Add one under BeepDrive → Fleet.
          </p>
        ) : null}
        {bikes.map((bike) => (
          <BikeRow key={bike.id} bike={bike} />
        ))}
      </div>
    </>
  );
}

function BikeRow({ bike }: { bike: BoardBike }) {
  const now = new Date();
  const activeHolds = bike.holds.filter((h) => new Date(h.startsAt) <= now);
  const laterHolds = bike.holds.filter((h) => new Date(h.startsAt) > now);

  return (
    <article className="overflow-hidden rounded-lg border border-[var(--office-line)] bg-[var(--office-surface)]">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--office-line)] px-5 py-4">
        <div className="min-w-0">
          <h2 className="text-16 font-medium text-[var(--office-text)]">
            {bike.name}
            {bike.status === "draft" ? (
              <span className="ml-2 align-middle text-12 font-normal text-[var(--office-faint)]">
                Draft — not on the website
              </span>
            ) : null}
          </h2>
          <p className="text-13 mt-0.5 text-[var(--office-muted)]">
            {bike.unitsTotal === 1
              ? "One machine"
              : `${bike.unitsTotal} machines`}{" "}
            ·{" "}
            <Link
              href={`/admin/content/rental-bikes/${bike.id}`}
              className="underline-offset-4 hover:underline"
            >
              edit in Fleet
            </Link>
          </p>
        </div>
        <Availability bike={bike} />
      </header>

      <DayStrip bike={bike} />

      {bike.overbooked > 0 ? (
        <p
          role="alert"
          className="text-13 mx-5 mb-3 rounded-md border border-[var(--color-clay)] bg-[var(--color-blush)] px-3 py-2 text-[var(--color-clay-ink)]"
        >
          More taken than you have on {bike.overbooked}{" "}
          {bike.overbooked === 1 ? "day" : "days"} — a hold overlaps bookings
          already made. Call those riders, or shorten the hold.
        </p>
      ) : null}

      <div className="grid gap-px border-t border-[var(--office-line)] bg-[var(--office-line)] md:grid-cols-3">
        <Column title="Out now" empty="Nothing out." count={bike.out.length}>
          {bike.out.map((r) => (
            <RentalLine key={r.reference} rental={r} when="back" />
          ))}
        </Column>

        <Column
          title="Coming up"
          empty="No bookings in the next 30 days."
          count={bike.upcoming.length}
        >
          {bike.upcoming.map((r) => (
            <RentalLine key={r.reference} rental={r} when="out" />
          ))}
        </Column>

        <Column
          title="Off the road"
          empty="On the road."
          count={bike.holds.length}
        >
          {[...activeHolds, ...laterHolds].map((h) => (
            <HoldLine key={h.id} hold={h} />
          ))}
          <TakeOffRoad bike={bike} />
        </Column>
      </div>
    </article>
  );
}

function Availability({ bike }: { bike: BoardBike }) {
  const free = bike.unitsFree;
  const tone = free === 0 ? "none" : free < bike.unitsTotal ? "some" : "all";

  const label =
    free === 0
      ? `${reasonLabel(bike.reason ?? "booked")} · ${
          bike.nextFreeAt
            ? `free ${stamp(bike.nextFreeAt)}`
            : "until further notice"
        }`
      : free === bike.unitsTotal
        ? bike.unitsTotal === 1
          ? "Available now"
          : `All ${bike.unitsTotal} available`
        : `${free} of ${bike.unitsTotal} available`;

  return (
    <span
      className={cn(
        "text-13 inline-flex items-center gap-2 rounded-full border px-3 py-1",
        tone === "all" &&
          "border-[var(--color-jade)] bg-[var(--color-mint)] text-[var(--color-jade-ink)]",
        tone === "some" &&
          "border-[var(--color-marigold)] bg-[var(--color-butter)] text-[var(--color-marigold-ink)]",
        tone === "none" &&
          "border-[var(--color-clay)] bg-[var(--color-blush)] text-[var(--color-clay-ink)]",
      )}
    >
      <span aria-hidden="true" className="size-2 rounded-full bg-current" />
      {label}
    </span>
  );
}

/** Fourteen days, one cell each, shaded by how much of the fleet is taken. */
function DayStrip({ bike }: { bike: BoardBike }) {
  return (
    <div className="overflow-x-auto px-5 py-4">
      <ol className="grid min-w-[40rem] grid-cols-14 gap-1">
        {bike.days.map((day, i) => {
          const share = day.taken / bike.unitsTotal;
          const d = new Date(`${day.date}T00:00:00Z`);
          const label = `${d.toLocaleDateString("en-IN", {
            weekday: "short",
            day: "numeric",
            month: "short",
            timeZone: "UTC",
          })}: ${
            day.taken === 0
              ? "all free"
              : day.taken > bike.unitsTotal
                ? `overbooked (${day.taken} taken, ${bike.unitsTotal} owned)`
                : `${day.taken} of ${bike.unitsTotal} taken`
          }`;
          return (
            <li
              key={day.date}
              title={label}
              aria-label={label}
              className={cn(
                "flex flex-col items-center rounded-md border px-1 py-1.5 text-center",
                share === 0 &&
                  "border-[var(--color-jade)]/40 bg-[var(--color-mint)] text-[var(--color-jade-ink)]",
                share > 0 &&
                  share < 1 &&
                  "border-[var(--color-marigold)] bg-[var(--color-butter)] text-[var(--color-marigold-ink)]",
                share === 1 &&
                  "border-[var(--color-clay)] bg-[var(--color-blush)] text-[var(--color-clay-ink)]",
                share > 1 &&
                  "border-[var(--color-clay-ink)] bg-[var(--color-clay)] text-white",
              )}
            >
              <span className="text-[10px] tracking-wide uppercase opacity-80">
                {i === 0
                  ? "Today"
                  : d.toLocaleDateString("en-IN", {
                      weekday: "short",
                      timeZone: "UTC",
                    })}
              </span>
              <span className="u-num text-14 font-medium">
                {d.getUTCDate()}
              </span>
              <span className="u-num text-[10px]">
                {share > 1
                  ? "over"
                  : `${Math.max(0, bike.unitsTotal - day.taken)}/${bike.unitsTotal}`}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function Legend() {
  const items = [
    ["bg-[var(--color-mint)] border-[var(--color-jade)]", "All free"],
    ["bg-[var(--color-butter)] border-[var(--color-marigold)]", "Some taken"],
    ["bg-[var(--color-blush)] border-[var(--color-clay)]", "None free"],
    ["bg-[var(--color-clay)] border-[var(--color-clay-ink)]", "Overbooked"],
  ] as const;
  return (
    <ul className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-12 text-[var(--office-muted)]">
      <li className="text-[var(--office-text)]">
        Next 14 days, free of owned:
      </li>
      {items.map(([swatch, label]) => (
        <li key={label} className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className={cn("size-3 rounded-sm border", swatch)}
          />
          {label}
        </li>
      ))}
    </ul>
  );
}

function Column({
  title,
  empty,
  count,
  children,
}: {
  title: string;
  empty: string;
  count: number;
  children: React.ReactNode;
}) {
  return (
    <section className="bg-[var(--office-surface)] px-5 py-4">
      <h3 className="text-12 font-medium tracking-[0.06em] text-[var(--office-faint)] uppercase">
        {title}
      </h3>
      <div className="mt-2 grid gap-2">
        {count === 0 ? (
          <p className="text-13 text-[var(--office-muted)]">{empty}</p>
        ) : null}
        {children}
      </div>
    </section>
  );
}

function RentalLine({
  rental,
  when,
}: {
  rental: BoardRental;
  when: "out" | "back";
}) {
  return (
    <div className="text-13 rounded-md border border-[var(--office-line)] px-3 py-2">
      <div className="flex items-center justify-between gap-2">
        <Link
          href={`/admin/rentals?q=${rental.reference}`}
          className="font-medium text-[var(--office-text)] underline-offset-4 hover:underline"
        >
          {rental.reference}
        </Link>
        {rental.overdue ? (
          <span className="rounded-full bg-[var(--color-blush)] px-2 py-0.5 text-12 text-[var(--color-clay-ink)]">
            Overdue
          </span>
        ) : rental.status === "pending-payment" ? (
          <span className="text-12 text-[var(--color-marigold-ink)]">
            Unpaid
          </span>
        ) : null}
      </div>
      <p className="text-[var(--office-muted)]">
        {rental.riderName} ·{" "}
        <a
          href={`tel:${rental.riderPhone}`}
          className="underline-offset-4 hover:underline"
        >
          {rental.riderPhone}
        </a>
      </p>
      <p className="u-num text-12 text-[var(--office-faint)]">
        {when === "back"
          ? `Due back ${stamp(rental.endsAt)}`
          : `${stamp(rental.startsAt)} → ${stamp(rental.endsAt)}`}
      </p>
    </div>
  );
}

function HoldLine({ hold }: { hold: Hold }) {
  const started = new Date(hold.startsAt) <= new Date();
  return (
    <div className="text-13 rounded-md border border-[var(--color-clay)]/50 bg-[var(--color-blush)]/40 px-3 py-2">
      <div className="flex items-center justify-between gap-2">
        <span className="font-medium text-[var(--office-text)]">
          {reasonLabel(hold.reason)}
          {hold.units > 1 ? ` · ${hold.units} machines` : ""}
        </span>
        <ActionForm
          action={releaseBikeHold}
          hidden={{ holdId: hold.id }}
          className="shrink-0 [&_button]:whitespace-nowrap"
        >
          <SubmitButton pendingLabel="Putting back…">
            {started ? "Back on the road" : "Cancel"}
          </SubmitButton>
        </ActionForm>
      </div>
      <p className="u-num text-12 text-[var(--office-muted)]">
        {started ? "Since" : "From"} {stamp(hold.startsAt)} ·{" "}
        {hold.endsAt ? `back ${stamp(hold.endsAt)}` : "until further notice"}
      </p>
      {hold.note ? (
        <p className="mt-1 text-12 text-[var(--office-muted)]">{hold.note}</p>
      ) : null}
      <details className="mt-1">
        <summary className="cursor-pointer text-12 text-[var(--office-muted)] hover:text-[var(--office-text)]">
          Change when it is back
        </summary>
        <ActionForm
          action={moveBikeHoldReturn}
          hidden={{ holdId: hold.id }}
          className="mt-2 flex flex-wrap items-end gap-2"
        >
          <label className="text-12 text-[var(--office-muted)]">
            Back on
            <input
              type="datetime-local"
              name="endsAt"
              defaultValue={hold.endsAt ? localValue(hold.endsAt) : ""}
              className="text-13 mt-1 block rounded-md border border-[var(--office-line)] bg-paper px-2 py-1 text-ink"
            />
          </label>
          <SubmitButton>Save</SubmitButton>
          <span className="basis-full text-12 text-[var(--office-faint)]">
            Leave empty for until further notice.
          </span>
        </ActionForm>
      </details>
    </div>
  );
}

function TakeOffRoad({ bike }: { bike: BoardBike }) {
  return (
    <details className="group rounded-md border border-dashed border-[var(--office-line-strong)] px-3 py-2">
      <summary className="text-13 cursor-pointer font-medium text-[var(--office-text)]">
        Take off the road…
      </summary>
      <ActionForm
        action={takeBikeOffRoad}
        hidden={{ bikeId: bike.id }}
        successMessage="Done. The website no longer offers it for that time."
        className="mt-3 grid gap-2.5"
      >
        <div className="grid grid-cols-2 gap-2">
          <label className="text-12 text-[var(--office-muted)]">
            How many
            <select
              name="units"
              defaultValue={String(bike.unitsTotal)}
              className={field}
            >
              {Array.from({ length: bike.unitsTotal }, (_, i) => i + 1).map(
                (n) => (
                  <option key={n} value={n}>
                    {n === bike.unitsTotal && n > 1 ? `All ${n}` : n}
                  </option>
                ),
              )}
            </select>
          </label>
          <label className="text-12 text-[var(--office-muted)]">
            Why
            <select name="reason" defaultValue="service" className={field}>
              {REASONS.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </label>
          <label className="text-12 text-[var(--office-muted)]">
            From
            <input type="datetime-local" name="startsAt" className={field} />
          </label>
          <label className="text-12 text-[var(--office-muted)]">
            Back on
            <input type="datetime-local" name="endsAt" className={field} />
          </label>
        </div>
        <p className="text-12 text-[var(--office-faint)]">
          Empty “From” is now. Empty “Back on” is until further notice — the
          website then says unavailable without a date.
        </p>
        <label className="text-12 text-[var(--office-muted)]">
          Note for the office (never shown to customers)
          <input
            name="note"
            placeholder="Clutch cable, at Sharma Motors"
            className={field}
          />
        </label>
        <div>
          <SubmitButton variant="solid" pendingLabel="Taking it off…">
            Take off the road
          </SubmitButton>
        </div>
      </ActionForm>
    </details>
  );
}

const field =
  "mt-1 block w-full rounded-md border border-[var(--office-line)] bg-paper px-2 py-1.5 text-13 text-ink";

/** `2027-03-05T03:30:00Z` -> `5 Mar, 09:00` in India. */
function stamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Kolkata",
  });
}

/** An instant as a `datetime-local` value in India. */
function localValue(iso: string): string {
  return new Date(new Date(iso).getTime() + 5.5 * 3_600_000)
    .toISOString()
    .slice(0, 16);
}
