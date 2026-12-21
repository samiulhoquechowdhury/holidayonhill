import type { Metadata } from "next";
import { apiFetch } from "@/lib/api";
import { formatINR } from "@/lib/currency";
import { formatRange } from "@/lib/date";
import {
  PageHeading,
  StatCard,
  FilterBar,
  FilterLink,
  SearchField,
  StatusPill,
  LoadError,
} from "@/components/admin/Shell";
import {
  ActionForm,
  SubmitSelect,
  SubmitButton,
} from "@/components/admin/ActionForm";
import { Icon } from "@/components/admin/icons";
import { setTripStatus, setTripNotes } from "../office-actions";

export const metadata: Metadata = {
  title: "Itineraries",
  robots: { index: false, follow: false, nocache: true },
};

export const dynamic = "force-dynamic";

type TripRequest = {
  id: string;
  createdAt: string;
  reference: string;
  stateName: string;
  party: string;
  startDate: string;
  endDate: string;
  nights: number;
  adults: number;
  children: number;
  childAges: (number | null)[];
  leadName: string;
  leadEmail: string;
  leadPhone: string;
  companions: unknown[];
  travellerNotes: string | null;
  total: number;
  deposit: number;
  status: string;
  staffNotes: string | null;
};

/**
 * Completed runs through the planner.
 *
 * ## Why cards, like enquiries, and unlike the rest of the office
 *
 * A trip request is a quoted itinerary with a party, dates and a price. The
 * fields that matter are not the same width and do not line up into columns
 * worth scanning — and the one an operator acts on, the traveller's own note,
 * is prose. The dense table is the right form for bookings and content; it is
 * the wrong one here.
 *
 * ## This read from Supabase until now
 *
 * Through `src/lib/trips.ts`, against a project that no longer exists. The
 * screen rendered an empty list regardless of how many itineraries had been
 * sent. It now reads the same Postgres as the rest of the office.
 *
 * ## Why the quote is shown as it was quoted
 *
 * `total` is the figure the traveller saw, stored on the row rather than
 * recomputed from today's prices. The itinerary is composed from content the
 * client can now edit in this very admin, so recomputing would silently
 * restate what somebody was promised last month.
 */
export default async function TripsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string; mine?: string }>;
}) {
  const { status, q, mine } = await searchParams;

  const params = new URLSearchParams({ limit: "100" });
  if (status) params.set("status", status);
  if (q) params.set("q", q);
  if (mine) params.set("mine", mine);

  const result = await apiFetch<TripRequest[]>(`/trip-requests?${params}`);

  if (!result.ok) {
    return (
      <>
        <PageHeading title="Itineraries" />
        <LoadError
          what="itineraries"
          message={result.error.message}
          details={result.error.details}
        />
      </>
    );
  }

  const rows = result.data;
  const meta = (result.meta ?? {}) as { total?: number; valueQuoted?: number };
  const live = rows.filter(
    (r) => r.status !== "lost" && r.status !== "closed",
  ).length;

  return (
    <>
      <PageHeading
        title="Itineraries"
        intro="Trips somebody built in the planner and sent, newest first."
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard
          label="Requests"
          icon="route"
          value={String(meta.total ?? rows.length)}
          hint="matching this filter"
        />
        <StatCard
          label="Still live"
          icon="inbox"
          value={String(live)}
          hint="not lost or closed"
        />
        <StatCard
          label="Quoted"
          icon="rupee"
          value={formatINR(meta.valueQuoted ?? 0)}
          hint="across this filter, as quoted"
        />
      </div>

      <div className="mt-6">
        <FilterBar>
          <FilterLink href="/admin/trips" active={!status && !mine}>
            All
          </FilterLink>
          {(
            [
              ["new", "New"],
              ["in_progress", "Working"],
              ["quoted", "Quoted"],
              ["confirmed", "Confirmed"],
              ["lost", "Lost"],
            ] as const
          ).map(([value, label]) => (
            <FilterLink
              key={value}
              href={`/admin/trips?status=${value}`}
              active={status === value}
            >
              {label}
            </FilterLink>
          ))}
          <FilterLink href="/admin/trips?mine=1" active={mine === "1"}>
            Mine
          </FilterLink>
          <SearchField
            action="/admin/trips"
            defaultValue={q}
            placeholder="reference, name, email"
            hidden={{ status, mine }}
          />
        </FilterBar>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[var(--office-line-strong)] bg-[var(--office-surface)] px-6 py-14 text-center">
          <p className="text-16 text-[var(--office-text)]">
            {q || status || mine
              ? "No trip requests match that filter."
              : "Nothing yet."}
          </p>
          <p className="mx-auto mt-2 max-w-sm text-14 text-[var(--office-muted)]">
            {q || status || mine
              ? "Try a different status, or clear the search."
              : "Completed itineraries from the planner land here as soon as they are sent."}
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((row) => (
            <li
              key={row.id}
              className="rounded-lg border border-[var(--office-line)] bg-[var(--office-surface)] p-4"
            >
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="u-num text-14 font-medium text-[var(--office-text)]">
                  {row.reference}
                </span>
                <span className="text-13 text-[var(--office-muted)]">
                  {row.stateName}
                </span>
                <span className="ml-auto flex items-center gap-2">
                  <span className="u-num text-14 text-[var(--office-text)]">
                    {formatINR(row.total)}
                  </span>
                  {row.deposit > 0 ? (
                    <span className="text-12 text-[var(--office-faint)]">
                      {formatINR(row.deposit)} deposit
                    </span>
                  ) : null}
                  <StatusPill status={row.status} />
                </span>
              </div>

              <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-12 text-[var(--office-faint)]">
                <span className="inline-flex items-center gap-1">
                  <Icon name="calendar" size={14} />
                  {formatRange(row.startDate, row.endDate)} · {row.nights}{" "}
                  {row.nights === 1 ? "night" : "nights"}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Icon name="users" size={14} />
                  {row.adults} {row.adults === 1 ? "adult" : "adults"}
                  {row.children > 0
                    ? `, ${row.children} ${row.children === 1 ? "child" : "children"}`
                    : ""}
                  {row.party ? ` · ${row.party}` : ""}
                </span>
              </p>

              <p className="text-13 mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="text-[var(--office-text)]">
                  {row.leadName}
                </span>
                <a
                  href={`mailto:${row.leadEmail}`}
                  className="text-[var(--office-muted)] underline decoration-transparent underline-offset-4 transition-colors hover:decoration-[var(--office-line-strong)]"
                >
                  {row.leadEmail}
                </a>
                <a
                  href={`tel:${row.leadPhone.replace(/\s+/g, "")}`}
                  className="u-num text-[var(--office-muted)]"
                >
                  {row.leadPhone}
                </a>
              </p>

              {row.travellerNotes ? (
                <p className="mt-3 border-l-2 border-[var(--office-line-strong)] pl-3 text-14 text-[var(--office-text)]">
                  {row.travellerNotes}
                </p>
              ) : null}

              <div className="mt-4 flex flex-wrap items-start gap-x-6 gap-y-3 border-t border-[var(--office-line)] pt-3">
                <ActionForm action={setTripStatus} hidden={{ id: row.id }}>
                  <SubmitSelect
                    name="status"
                    label={`Status for ${row.reference}`}
                    defaultValue={row.status}
                    options={[
                      { value: "new", label: "New" },
                      { value: "in_progress", label: "Working on it" },
                      { value: "quoted", label: "Quoted" },
                      { value: "confirmed", label: "Confirmed" },
                      { value: "lost", label: "Lost" },
                      { value: "closed", label: "Closed" },
                    ]}
                  />
                </ActionForm>

                <ActionForm
                  action={setTripNotes}
                  hidden={{ id: row.id }}
                  className="min-w-0 flex-1"
                  successMessage="Saved."
                >
                  <label htmlFor={`notes-${row.id}`} className="sr-only">
                    Office notes for {row.reference}
                  </label>
                  <div className="flex items-start gap-2">
                    <textarea
                      id={`notes-${row.id}`}
                      name="staffNotes"
                      rows={1}
                      defaultValue={row.staffNotes ?? ""}
                      placeholder="Office notes — never shown to the traveller"
                      className="text-13 min-h-8 w-full resize-y rounded-md border border-[var(--office-line-strong)] bg-[var(--office-surface)] px-2.5 py-1.5 text-[var(--office-text)] placeholder:text-[var(--office-faint)]"
                    />
                    <SubmitButton>Save</SubmitButton>
                  </div>
                </ActionForm>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
