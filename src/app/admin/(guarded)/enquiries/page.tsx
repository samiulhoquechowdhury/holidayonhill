import type { Metadata } from "next";
import { apiFetch } from "@/lib/api";
import { getDestinationName } from "@/content/destinations";
import type { StateSlug } from "@/content/types";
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
import { setEnquiryStatus, setEnquiryNotes } from "../office-actions";

export const metadata: Metadata = {
  title: "Client enquiries",
  robots: { index: false, follow: false, nocache: true },
};

/* Read fresh on every load. A cached list of who needs calling back is worse
   than no list: it is a list that is quietly wrong. */
export const dynamic = "force-dynamic";

type Enquiry = {
  id: string;
  createdAt: string;
  name: string;
  email: string;
  phone: string | null;
  state: string | null;
  month: string | null;
  partySize: number | null;
  message: string;
  source: string;
  status: "new" | "in_progress" | "closed";
  staffNotes: string | null;
  handledAt: string | null;
};

/**
 * Every contact-form message.
 *
 * ## Why this is cards and not the table the rest of the office uses
 *
 * The message is the point, and a message does not fit in a cell. A table of
 * forty rows with the body truncated to forty characters would make an
 * operator open every one to find out which matter — so the row *is* the
 * message, and the metadata sits around it.
 *
 * This is the one screen in the office where the dense table is the wrong
 * form, and it is worth saying so rather than letting it look like an
 * oversight.
 *
 * ## What changed besides the styling
 *
 * It read from Supabase, through `src/lib/enquiries.ts`. That project is
 * gone — the URL left in `.env.local` resolves to nothing — so this screen
 * was not just visually out of step with the rest of the admin, it was
 * showing an empty inbox no matter how many enquiries had arrived. It now
 * reads the same Postgres as everything else, through the API.
 */
export default async function EnquiriesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string; mine?: string }>;
}) {
  const { status, q, mine } = await searchParams;

  const params = new URLSearchParams({ limit: "100" });
  if (status) params.set("status", status);
  if (q) params.set("q", q);
  if (mine) params.set("mine", mine);

  const result = await apiFetch<Enquiry[]>(`/enquiries?${params}`);

  if (!result.ok) {
    return (
      <>
        <PageHeading title="Client enquiries" />
        <LoadError
          what="enquiries"
          message={result.error.message}
          details={result.error.details}
        />
      </>
    );
  }

  const rows = result.data;
  const total =
    (result.meta as { total?: number } | undefined)?.total ?? rows.length;
  const open = rows.filter((r) => r.status !== "closed").length;
  const unread = rows.filter((r) => r.status === "new").length;

  return (
    <>
      <PageHeading
        title="Client enquiries"
        intro="Messages from the contact form, newest first."
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard
          label="Total"
          icon="inbox"
          value={String(total)}
          hint="matching this filter"
        />
        <StatCard
          label="Open"
          icon="route"
          value={String(open)}
          hint="not yet closed"
        />
        <StatCard
          label="Unopened"
          icon="alert"
          value={String(unread)}
          hint="nobody has looked at these"
          tone="attention"
        />
      </div>

      <div className="mt-6">
        <FilterBar>
          <FilterLink href="/admin/enquiries" active={!status && !mine}>
            All
          </FilterLink>
          <FilterLink
            href="/admin/enquiries?status=new"
            active={status === "new"}
          >
            New
          </FilterLink>
          <FilterLink
            href="/admin/enquiries?status=in_progress"
            active={status === "in_progress"}
          >
            Working
          </FilterLink>
          <FilterLink
            href="/admin/enquiries?status=closed"
            active={status === "closed"}
          >
            Closed
          </FilterLink>
          <FilterLink href="/admin/enquiries?mine=1" active={mine === "1"}>
            Mine
          </FilterLink>
          <SearchField
            action="/admin/enquiries"
            defaultValue={q}
            placeholder="name, email, message"
            hidden={{ status, mine }}
          />
        </FilterBar>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[var(--office-line-strong)] bg-[var(--office-surface)] px-6 py-14 text-center">
          <p className="text-16 text-[var(--office-text)]">
            {q || status || mine
              ? "No enquiries match that filter."
              : "Nothing yet."}
          </p>
          <p className="mx-auto mt-2 max-w-sm text-14 text-[var(--office-muted)]">
            {q || status || mine
              ? "Try a different status, or clear the search."
              : "Messages from the contact form land here the moment they are sent."}
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((row) => (
            <li
              key={row.id}
              className="rounded-lg border border-[var(--office-line)] bg-[var(--office-surface)] p-4"
            >
              {/* --- Who, and when ---------------------------------- */}
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="text-14 font-medium text-[var(--office-text)]">
                  {row.name}
                </span>
                <a
                  href={`mailto:${row.email}`}
                  className="text-13 text-[var(--office-muted)] underline decoration-transparent underline-offset-4 transition-colors hover:decoration-[var(--office-line-strong)]"
                >
                  {row.email}
                </a>
                {row.phone ? (
                  <a
                    href={`tel:${row.phone}`}
                    className="u-num text-13 text-[var(--office-muted)]"
                  >
                    {row.phone}
                  </a>
                ) : null}

                <span className="ml-auto flex items-center gap-2">
                  <StatusPill status={row.status} />
                  <time
                    dateTime={row.createdAt}
                    className="text-12 text-[var(--office-faint)]"
                  >
                    {formatWhen(row.createdAt)}
                  </time>
                </span>
              </div>

              {/* --- What they asked for ---------------------------- */}
              {row.state || row.month || row.partySize ? (
                <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-12 text-[var(--office-faint)]">
                  {row.state ? (
                    <span className="inline-flex items-center gap-1">
                      <Icon name="layers" size={14} />
                      {getDestinationName(row.state as StateSlug)}
                    </span>
                  ) : null}
                  {row.month ? (
                    <span className="inline-flex items-center gap-1">
                      <Icon name="calendar" size={14} />
                      {row.month}
                    </span>
                  ) : null}
                  {row.partySize ? (
                    <span className="inline-flex items-center gap-1">
                      <Icon name="users" size={14} />
                      {row.partySize}{" "}
                      {row.partySize === 1 ? "traveller" : "travellers"}
                    </span>
                  ) : null}
                  {row.source !== "contact" ? (
                    <span className="u-label rounded bg-[var(--office-sunken)] px-1.5 py-0.5 text-[10px]">
                      {row.source.replace(/-/g, " ")}
                    </span>
                  ) : null}
                </p>
              ) : null}

              {/* --- The message ------------------------------------ */}
              <p className="mt-3 text-14 whitespace-pre-wrap text-[var(--office-text)]">
                {row.message}
              </p>

              {/* --- What the office does about it ------------------ */}
              <div className="mt-4 flex flex-wrap items-start gap-x-6 gap-y-3 border-t border-[var(--office-line)] pt-3">
                <ActionForm action={setEnquiryStatus} hidden={{ id: row.id }}>
                  <SubmitSelect
                    name="status"
                    label={`Status for the enquiry from ${row.name}`}
                    defaultValue={row.status}
                    options={[
                      { value: "new", label: "New" },
                      { value: "in_progress", label: "Working on it" },
                      { value: "closed", label: "Closed" },
                    ]}
                  />
                </ActionForm>

                <ActionForm
                  action={setEnquiryNotes}
                  hidden={{ id: row.id }}
                  className="min-w-0 flex-1"
                  successMessage="Saved."
                >
                  <label htmlFor={`notes-${row.id}`} className="sr-only">
                    Office notes for the enquiry from {row.name}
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

/**
 * "3 Dec" or "3 Dec 2026", built from parts rather than from
 * `toLocaleDateString`.
 *
 * Intl output depends on the runtime's ICU data, and Node's need not match
 * the browser's — which showed up elsewhere in this admin as a hydration
 * mismatch. Formatting from the date's own numbers removes that whole class
 * of difference.
 */
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function formatWhen(iso: string): string {
  const d = new Date(iso);
  const day = d.getDate();
  const month = MONTHS[d.getMonth()] ?? "";
  const year = d.getFullYear();
  return year === new Date().getFullYear()
    ? `${day} ${month}`
    : `${day} ${month} ${year}`;
}
