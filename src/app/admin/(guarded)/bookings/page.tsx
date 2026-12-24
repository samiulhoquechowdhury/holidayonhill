import type { Metadata } from "next";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { formatINR } from "@/lib/currency";
import { formatRange } from "@/lib/date";
import {
  PageHeading,
  SectionLabel,
  DataTable,
  Row,
  Cell,
  NameCell,
  StatusPill,
  LoadError,
  StatCard,
  FilterBar,
  FilterLink,
  SearchField,
} from "@/components/admin/Shell";

export const metadata: Metadata = {
  title: "Bookings",
  robots: { index: false, follow: false, nocache: true },
};

export const dynamic = "force-dynamic";

type Booking = {
  id: string;
  reference: string;
  kind: string;
  title: string;
  leadName: string;
  leadEmail: string;
  startDate: string;
  endDate: string;
  travellers: number;
  total: number;
  amountPaid: number;
  status: string;
  bookedAt: string;
};

const STATUSES = [
  "pending-payment",
  "confirmed",
  "completed",
  "cancelled",
] as const;

/**
 * What was booked. The labels are the office's words, not the enum's: the
 * column stores "moto" and "stay", and nobody says either out loud.
 */
const KINDS = [
  { value: "tour", label: "Tours" },
  { value: "moto", label: "Expeditions" },
  { value: "stay", label: "Homestays" },
  { value: "event", label: "Events" },
] as const;

type Filters = {
  status?: string;
  q?: string;
  kind?: string;
  from?: string;
  to?: string;
  on?: string;
};

/**
 * A URL for this page with one filter changed and the rest kept.
 *
 * Every filter used to be written as `?status=x`, which silently dropped
 * whatever else was set — picking a status threw away the search, and with
 * dates and kinds in the mix that would have been four ways to lose your
 * place. Passing `undefined` clears a single filter.
 */
function filterHref(current: Filters, change: Partial<Filters>): string {
  const next = { ...current, ...change };
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(next)) {
    if (value) params.set(key, value);
  }
  const query = params.toString();
  return query ? `/admin/bookings?${query}` : "/admin/bookings";
}

/**
 * Every booking, with what has been paid against it.
 *
 * ## Why the totals come from the API and not from this page
 *
 * The figures above the table are for the whole filtered set, not the page of
 * fifty being shown. Summing the rows here would give "the total of what you
 * can see", which answers no question anybody has — and would quietly change
 * when somebody turned the page. `/bookings` returns `valueBooked` and
 * `valuePaid` computed over the same `WHERE` clause as the rows.
 *
 * ## Why the filters are links and not a form
 *
 * Each filter is a URL. That makes a filtered view something an operator can
 * bookmark, send to a colleague, or reach from the dashboard tile — all of
 * which a client-side form state cannot do. It also means this page needs no
 * JavaScript at all.
 */
export default async function AdminBookingsPage({
  searchParams,
}: {
  searchParams: Promise<Filters>;
}) {
  const filters = await searchParams;
  const { status, q, kind, from, to } = filters;
  /* Only the two the API knows; anything else would be a silent no-op. */
  const on = filters.on === "booked" ? "booked" : "start";

  const params = new URLSearchParams({ limit: "100" });
  if (status) params.set("status", status);
  if (q) params.set("q", q);
  if (kind) params.set("kind", kind);
  if (from) params.set("from", from);
  if (to) params.set("to", to);
  if (from || to) params.set("on", on);

  const anyFilter = Boolean(status || q || kind || from || to);

  const result = await apiFetch<Booking[]>(`/bookings?${params}`);

  if (!result.ok) {
    return (
      <>
        <PageHeading title="Bookings" />
        <LoadError
          what="bookings"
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
  };

  return (
    <>
      <PageHeading
        title="Bookings"
        intro="What has been sold, and what has been paid for it."
      />

      {/*
        Totals for the whole filtered set, not just the rows on screen.
        "The total of what you can see" answers no question anybody has, and
        it would change silently when somebody turned the page.
      */}
      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard
          label="Bookings"
          icon="receipt"
          value={String(meta.total ?? rows.length)}
          hint="matching this filter"
        />
        <StatCard
          label="Value"
          icon="rupee"
          value={formatINR(meta.valueBooked ?? 0)}
          hint="as quoted"
        />
        <StatCard
          label="Outstanding"
          icon="alert"
          value={formatINR((meta.valueBooked ?? 0) - (meta.valuePaid ?? 0))}
          hint="still to collect"
          tone="attention"
        />
      </div>

      <SectionLabel>All bookings</SectionLabel>

      <FilterBar>
        <FilterLink
          href={filterHref(filters, { status: undefined })}
          active={!status}
        >
          Any status
        </FilterLink>
        {STATUSES.map((s) => (
          <FilterLink
            key={s}
            href={filterHref(filters, { status: s })}
            active={status === s}
          >
            {s.replace(/-/g, " ")}
          </FilterLink>
        ))}
        <SearchField
          action="/admin/bookings"
          defaultValue={q}
          placeholder="reference, name, email"
          /* Everything else, so searching does not drop the other filters. */
          hidden={{ status, kind, from, to, on: from || to ? on : undefined }}
        />
      </FilterBar>

      <FilterBar>
        <FilterLink
          href={filterHref(filters, { kind: undefined })}
          active={!kind}
        >
          Everything
        </FilterLink>
        {KINDS.map((k) => (
          <FilterLink
            key={k.value}
            href={filterHref(filters, { kind: k.value })}
            active={kind === k.value}
          >
            {k.label}
          </FilterLink>
        ))}

        {/*
          A GET form, so the range lands in the URL like every other filter
          and the view stays bookmarkable. `on` is a select rather than two
          more links because it qualifies the dates beside it — "between
          these dates" is meaningless until you say which date.
        */}
        <form
          method="GET"
          action="/admin/bookings"
          className="ml-auto flex flex-wrap items-center gap-1.5"
        >
          {status ? <input type="hidden" name="status" value={status} /> : null}
          {kind ? <input type="hidden" name="kind" value={kind} /> : null}
          {q ? <input type="hidden" name="q" value={q} /> : null}

          <label htmlFor="on" className="sr-only">
            Which date to filter on
          </label>
          <select
            id="on"
            name="on"
            defaultValue={on}
            className="text-13 min-h-8 rounded-md border border-[var(--office-line)] bg-[var(--office-field)] px-2"
          >
            <option value="start">Travelling</option>
            <option value="booked">Booked</option>
          </select>

          <label htmlFor="from" className="sr-only">
            From date
          </label>
          <input
            id="from"
            type="date"
            name="from"
            defaultValue={from ?? ""}
            className="text-13 min-h-8 rounded-md border border-[var(--office-line)] bg-[var(--office-field)] px-2"
          />
          <span className="text-13 text-[var(--office-faint)]">to</span>
          <label htmlFor="to" className="sr-only">
            To date
          </label>
          <input
            id="to"
            type="date"
            name="to"
            defaultValue={to ?? ""}
            className="text-13 min-h-8 rounded-md border border-[var(--office-line)] bg-[var(--office-field)] px-2"
          />
          <button
            type="submit"
            className="text-13 min-h-8 rounded-md border border-[var(--office-line)] px-2.5"
          >
            Apply
          </button>
          {from || to ? (
            <FilterLink
              href={filterHref(filters, { from: undefined, to: undefined })}
              active={false}
            >
              Clear dates
            </FilterLink>
          ) : null}
        </form>
      </FilterBar>

      {anyFilter ? (
        <p className="text-13 -mt-2 mb-4 text-[var(--office-faint)]">
          Showing {meta.total ?? rows.length} of all bookings.{" "}
          <Link href="/admin/bookings" className="underline">
            Clear every filter
          </Link>
          .
        </p>
      ) : null}

      <DataTable
        columns={[
          { label: "Reference" },
          { label: "Trip" },
          { label: "Traveller" },
          { label: "Dates" },
          { label: "Total", numeric: true },
          { label: "Paid", numeric: true },
          { label: "Status" },
        ]}
        empty={
          anyFilter
            ? {
                title: "No bookings match these filters.",
                hint: "Widen the dates, choose another type, or clear them.",
              }
            : {
                title: "No bookings yet.",
                hint: "They appear here as soon as somebody books a trip.",
              }
        }
      >
        {rows.map((b) => (
          <Row key={b.id}>
            <NameCell
              label="Reference"
              title={b.reference}
              href={`/admin/bookings/${b.reference}`}
            />
            <NameCell label="Trip" title={b.title} secondary={b.kind} />
            <NameCell
              label="Traveller"
              title={b.leadName}
              secondary={b.leadEmail}
            />
            <Cell label="Dates">{formatRange(b.startDate, b.endDate)}</Cell>
            <Cell label="Total" numeric>
              {formatINR(b.total)}
            </Cell>
            <Cell label="Paid" numeric>
              {/*
                The shortfall is what an operator is looking for, so it is
                shown rather than left as arithmetic between two columns.
              */}
              {formatINR(b.amountPaid)}
              {b.amountPaid < b.total && b.status !== "cancelled" ? (
                <span className="ml-2 text-12 text-[var(--color-clay-ink)]">
                  {formatINR(b.total - b.amountPaid)} due
                </span>
              ) : null}
            </Cell>
            <Cell label="Status">
              <StatusPill status={b.status} />
            </Cell>
          </Row>
        ))}
      </DataTable>
    </>
  );
}
