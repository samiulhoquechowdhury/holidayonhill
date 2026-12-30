import type { Metadata } from "next";
import { apiFetch } from "@/lib/api";
import {
  PageHeading,
  StatCard,
  FilterBar,
  FilterLink,
  SearchField,
  DataTable,
  Row,
  Cell,
  LoadError,
} from "@/components/admin/Shell";
import { ActionForm, SubmitSelect } from "@/components/admin/ActionForm";
import { setRentalStatus, recordRentalPayment } from "../office-actions";

export const metadata: Metadata = {
  title: "BeepDrive rentals",
  robots: { index: false, follow: false, nocache: true },
};

/* Read fresh on every load. A cached list of which bikes are out is worse
   than no list: it is a list somebody will hand keys out against. */
export const dynamic = "force-dynamic";

type Rental = {
  id: string;
  reference: string;
  bikeName: string;
  startsAt: string;
  endsAt: string;
  days: number;
  pickupLocation: string;
  dropLocation: string | null;
  total: number;
  deposit: number;
  amountPaid: number;
  riderName: string;
  riderEmail: string;
  riderPhone: string;
  licenceNumber: string | null;
  riderNotes: string | null;
  status: "pending-payment" | "confirmed" | "out" | "returned" | "cancelled";
  collectedAt: string | null;
  returnedAt: string | null;
  bookedAt: string;
};

const STATUSES = [
  { value: "pending-payment", label: "Awaiting payment" },
  { value: "confirmed", label: "Confirmed" },
  { value: "out", label: "Out with the rider" },
  { value: "returned", label: "Back" },
  { value: "cancelled", label: "Cancelled" },
] as const;

/**
 * Every BeepDrive hire.
 *
 * ## Why this is not the Bookings tab
 *
 * It is a different question. A booking is answered by "who is going where,
 * and have they paid"; a rental is answered by "which machine is out, and
 * when is it due back". The columns that matter are different, the statuses
 * are different, and merging them would mean a list where half the rows have
 * no return date and the other half have no bike.
 *
 * ## Why the status is a dropdown and not five buttons
 *
 * A rental moves through its states in order and the office sets one at a
 * time. Five buttons per row is forty controls on a screen of eight rows, and
 * the one somebody wants is almost always the next one. The select submits on
 * change, with a real submit button behind it for anybody without JavaScript.
 *
 * Collecting and returning are not separate controls: moving a hire to "out"
 * stamps the collection time and "back" stamps the return, in the API. One
 * thing to set, nothing to forget.
 */
export default async function RentalsPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    status?: string;
    on?: string;
    from?: string;
    to?: string;
  }>;
}) {
  const sp = await searchParams;

  const params = new URLSearchParams();
  if (sp.q) params.set("q", sp.q);
  if (sp.status) params.set("status", sp.status);
  if (sp.on) params.set("on", sp.on);
  if (sp.from) params.set("from", sp.from);
  if (sp.to) params.set("to", sp.to);
  params.set("limit", "100");

  const result = await apiFetch<Rental[]>(`/rentals?${params}`);

  if (!result.ok) {
    return (
      <>
        <PageHeading title="BeepDrive rentals" />
        <LoadError
          what="rentals"
          message={result.error.message}
          details={result.error.details}
        />
      </>
    );
  }

  const rows = result.data;
  const meta = (result.meta ?? {}) as {
    total?: number;
    valueBooked?: number;
    valuePaid?: number;
    deposits?: number;
  };

  /* Keeps the other filters when one changes, so they compose. */
  const href = (change: Record<string, string | undefined>) => {
    const next = new URLSearchParams();
    for (const [key, value] of Object.entries({ ...sp, ...change })) {
      if (value) next.set(key, value);
    }
    const qs = next.toString();
    return qs ? `/admin/rentals?${qs}` : "/admin/rentals";
  };

  const filtered = Boolean(sp.q || sp.status || sp.from || sp.to);
  const outstanding =
    (meta.valueBooked ?? 0) + (meta.deposits ?? 0) - (meta.valuePaid ?? 0);

  return (
    <>
      <PageHeading
        title="BeepDrive rentals"
        intro="Self-drive hires from beepdrive.in — which machine is out, and when it is due back."
        count={`${(meta.total ?? 0).toLocaleString("en-IN")} ${
          meta.total === 1 ? "rental" : "rentals"
        }`}
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          href={href({ status: "out" })}
          label="Out right now"
          value={rows
            .filter((r) => r.status === "out")
            .length.toLocaleString("en-IN")}
          hint="Machines with a rider"
          icon="bike"
        />
        <StatCard
          label="Hire booked"
          value={`₹${(meta.valueBooked ?? 0).toLocaleString("en-IN")}`}
          hint="Excluding cancellations"
          icon="rupee"
        />
        <StatCard
          label="Deposits held"
          value={`₹${(meta.deposits ?? 0).toLocaleString("en-IN")}`}
          hint="Returned when the bike is back"
          icon="archive"
        />
        <StatCard
          label="Still to collect"
          value={`₹${Math.max(0, outstanding).toLocaleString("en-IN")}`}
          hint="Hire and deposit, less what is paid"
          icon="alert"
        />
      </div>

      <div className="mt-6 grid gap-3">
        <SearchField
          action="/admin/rentals"
          defaultValue={sp.q}
          placeholder="Search by reference, rider, phone or bike"
          hidden={{ status: sp.status, on: sp.on, from: sp.from, to: sp.to }}
        />

        <FilterBar>
          <FilterLink href={href({ status: undefined })} active={!sp.status}>
            Every rental
          </FilterLink>
          {STATUSES.map((s) => (
            <FilterLink
              key={s.value}
              href={href({ status: s.value })}
              active={sp.status === s.value}
            >
              {s.label}
            </FilterLink>
          ))}
        </FilterBar>

        {/* A plain GET form, so a date range is a URL somebody can send on. */}
        <form
          method="GET"
          action="/admin/rentals"
          className="flex flex-wrap items-end gap-3 rounded-lg border border-[var(--office-line)] bg-[var(--office-surface)] px-4 py-3"
        >
          {sp.q ? <input type="hidden" name="q" value={sp.q} /> : null}
          {sp.status ? (
            <input type="hidden" name="status" value={sp.status} />
          ) : null}

          <label className="text-12 text-[var(--office-muted)]">
            Dates are
            <select
              name="on"
              defaultValue={sp.on ?? "start"}
              className="mt-1 block rounded-lg border border-[var(--office-line)] bg-paper px-3 py-1.5 text-14 text-ink"
            >
              <option value="start">when the hire starts</option>
              <option value="booked">when it was booked</option>
            </select>
          </label>
          <label className="text-12 text-[var(--office-muted)]">
            From
            <input
              type="date"
              name="from"
              defaultValue={sp.from}
              className="mt-1 block rounded-lg border border-[var(--office-line)] bg-paper px-3 py-1.5 text-14 text-ink"
            />
          </label>
          <label className="text-12 text-[var(--office-muted)]">
            To
            <input
              type="date"
              name="to"
              defaultValue={sp.to}
              className="mt-1 block rounded-lg border border-[var(--office-line)] bg-paper px-3 py-1.5 text-14 text-ink"
            />
          </label>
          <button
            type="submit"
            className="text-13 rounded-lg border border-[var(--office-line-strong)] px-3.5 py-2 text-[var(--office-text)] hover:bg-[var(--office-sunken)]"
          >
            Apply dates
          </button>
        </form>

        {filtered ? (
          <p className="text-13 text-[var(--office-muted)]">
            Showing a filtered list.{" "}
            <a
              href="/admin/rentals"
              className="underline underline-offset-4 hover:text-[var(--office-text)]"
            >
              Clear every filter
            </a>
          </p>
        ) : null}
      </div>

      <div className="mt-4">
        <DataTable
          columns={[
            { label: "Reference" },
            { label: "Bike" },
            { label: "Out — back" },
            { label: "Rider" },
            { label: "Money", numeric: true },
            { label: "Status" },
          ]}
          empty={{
            title: filtered
              ? "No rentals match those filters."
              : "No rentals yet.",
            hint: filtered
              ? "Try a wider date range, or clear the filters."
              : "Hires taken on beepdrive.in appear here straight away.",
          }}
        >
          {rows.map((rental) => (
            <Row key={rental.id}>
              <Cell label="Reference">
                <span className="text-14 font-medium">{rental.reference}</span>
                <span className="block text-12 text-[var(--office-muted)]">
                  Booked {shortDate(rental.bookedAt)}
                </span>
              </Cell>

              <Cell label="Bike">
                <span className="text-14">{rental.bikeName}</span>
                <span className="block text-12 text-[var(--office-muted)]">
                  {rental.pickupLocation}
                  {rental.dropLocation &&
                  rental.dropLocation !== rental.pickupLocation
                    ? ` → ${rental.dropLocation}`
                    : null}
                </span>
              </Cell>

              <Cell label="Out — back">
                <span className="text-13 whitespace-nowrap">
                  {stamp(rental.startsAt)}
                </span>
                <span className="text-13 block whitespace-nowrap text-[var(--office-muted)]">
                  {stamp(rental.endsAt)}
                  <span className="text-12"> · {rental.days}d</span>
                </span>
              </Cell>

              <Cell label="Rider">
                <span className="text-14">{rental.riderName}</span>
                <a
                  href={`tel:${rental.riderPhone}`}
                  className="block text-12 text-[var(--office-muted)] underline-offset-4 hover:underline"
                >
                  {rental.riderPhone}
                </a>
              </Cell>

              <Cell label="Money" numeric>
                <span className="text-14">
                  ₹{rental.total.toLocaleString("en-IN")}
                </span>
                <span className="block text-12 text-[var(--office-muted)]">
                  +₹{rental.deposit.toLocaleString("en-IN")} deposit
                </span>
                {/*
                  The total taken, not an amount to add. Pre-filled with what
                  is recorded, so the office corrects a figure rather than
                  doing arithmetic — the common case is "they have now paid
                  the lot", not "they paid another 500".
                */}
                <ActionForm action={recordRentalPayment} className="mt-1">
                  <input
                    type="hidden"
                    name="reference"
                    value={rental.reference}
                  />
                  <label
                    className="sr-only"
                    htmlFor={`paid-${rental.reference}`}
                  >
                    Total taken so far for {rental.reference}
                  </label>
                  <span className="inline-flex items-center gap-1">
                    <span className="text-12 text-[var(--office-muted)]">
                      Paid ₹
                    </span>
                    <input
                      id={`paid-${rental.reference}`}
                      name="amountPaid"
                      inputMode="numeric"
                      defaultValue={String(rental.amountPaid)}
                      className="text-13 w-20 rounded border border-[var(--office-line)] bg-paper px-1.5 py-0.5 text-right text-ink"
                    />
                    <button
                      type="submit"
                      className="rounded border border-[var(--office-line-strong)] px-1.5 py-0.5 text-12 hover:bg-[var(--office-sunken)]"
                    >
                      Save
                    </button>
                  </span>
                </ActionForm>
              </Cell>

              <Cell label="Status" tight>
                <ActionForm action={setRentalStatus}>
                  <input
                    type="hidden"
                    name="reference"
                    value={rental.reference}
                  />
                  <SubmitSelect
                    name="status"
                    defaultValue={rental.status}
                    options={STATUSES.map((s) => ({ ...s }))}
                    label={`Status for ${rental.reference}`}
                  />
                </ActionForm>
                {rental.collectedAt ? (
                  <span className="mt-1 block text-12 text-[var(--office-muted)]">
                    Collected {shortDate(rental.collectedAt)}
                    {rental.returnedAt
                      ? `, back ${shortDate(rental.returnedAt)}`
                      : null}
                  </span>
                ) : null}
              </Cell>
            </Row>
          ))}
        </DataTable>

        {(meta.total ?? 0) > rows.length ? (
          <p className="text-13 mt-3 text-[var(--office-muted)]">
            Showing the most recent {rows.length} of{" "}
            {(meta.total ?? 0).toLocaleString("en-IN")}. Narrow the dates to see
            further back.
          </p>
        ) : null}
      </div>
    </>
  );
}

/** `2027-03-05T09:00:00Z` -> `5 Mar, 09:00`. */
function stamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

/** `2026-12-21T...` -> `21 Dec`. */
function shortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}
