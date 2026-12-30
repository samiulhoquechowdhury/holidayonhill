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

export const metadata: Metadata = {
  title: "Activity log",
  robots: { index: false, follow: false, nocache: true },
};

/* Read fresh on every load. A cached answer to "who signed in" is worse than
   no answer: it is an answer somebody will act on. */
export const dynamic = "force-dynamic";

type Entry = {
  id: string;
  action: string;
  entity: string;
  entityId: string | null;
  entityLabel: string | null;
  actorEmail: string | null;
  actorUserId: string | null;
  before: unknown;
  after: unknown;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
};

type Meta = {
  total: number;
  limit: number;
  offset: number;
  actions: { action: string; n: number }[];
};

/**
 * Who signed in, and who changed what.
 *
 * ## Administrators only
 *
 * Enforced by the API, which refuses this to a staff account — see the note
 * on the endpoint. The nav item is hidden from staff as well, but that is
 * tidiness, not the control: hiding a link protects nothing.
 *
 * ## Why sign-ins and changes are one list and not two tabs
 *
 * The question somebody actually arrives with is "what happened around four
 * o'clock yesterday", and the answer is usually a sign-in followed by the
 * changes that sign-in made. Splitting them means reading two screens and
 * interleaving them by eye. The action filter narrows to sign-ins alone in
 * one click for the times the question really is only about access.
 *
 * ## Why the before/after is shown as JSON
 *
 * It is a diff of the changed columns, so the keys are column names and the
 * values are whatever was in them. Rendering that as prose would mean a
 * sentence template per column, which is forty templates to maintain and a
 * silent gap for the forty-first. Shown as it is, it is complete and it is
 * honest about being technical; the action, the actor and the thing acted on
 * — which is what somebody usually needs — are all in plain words beside it.
 */
export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    action?: string;
    entity?: string;
    from?: string;
    to?: string;
  }>;
}) {
  const sp = await searchParams;

  const params = new URLSearchParams();
  if (sp.q) params.set("q", sp.q);
  if (sp.action) params.set("action", sp.action);
  if (sp.entity) params.set("entity", sp.entity);
  if (sp.from) params.set("from", sp.from);
  if (sp.to) params.set("to", sp.to);
  params.set("limit", "100");

  const result = await apiFetch<Entry[]>(`/audit?${params}`);

  if (!result.ok) {
    return (
      <>
        <PageHeading title="Activity log" />
        <LoadError
          what="the activity log"
          message={result.error.message}
          details={result.error.details}
        />
      </>
    );
  }

  const entries = result.data;
  /*
   * `apiFetch` types `meta` as an open record, because every endpoint's is
   * different and the one type cannot cover them all. Narrowed here, with
   * every field optional, so a meta the API stops sending is an absent value
   * rather than a crash on a property of undefined.
   */
  const meta = (result.meta ?? {}) as Partial<Meta>;
  const actions = meta.actions ?? [];
  const total = meta.total ?? 0;
  const tally = Object.fromEntries(actions.map((a) => [a.action, a.n]));

  const signIns = tally["login"] ?? 0;
  const failures = tally["login-failed"] ?? 0;

  /* Keeps the other filters when one changes. Without it, picking an action
     silently drops the date range somebody set a moment ago. */
  const href = (change: Record<string, string | undefined>) => {
    const next = new URLSearchParams();
    const merged = { ...sp, ...change };
    for (const [key, value] of Object.entries(merged)) {
      if (value) next.set(key, value);
    }
    const qs = next.toString();
    return qs ? `/admin/audit?${qs}` : "/admin/audit";
  };

  const filtered = Boolean(sp.q || sp.action || sp.entity || sp.from || sp.to);

  return (
    <>
      <PageHeading
        title="Activity log"
        intro="Every sign-in and every change made in the office, newest first. Nothing here can be edited or removed."
        count={`${total.toLocaleString("en-IN")} ${total === 1 ? "entry" : "entries"}`}
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard
          href={href({ action: "login", from: undefined, to: undefined })}
          label="Sign-ins"
          value={signIns.toLocaleString("en-IN")}
          hint="Successful, all time"
          icon="users"
        />
        <StatCard
          href={href({
            action: "login-failed",
            from: undefined,
            to: undefined,
          })}
          label="Failed sign-ins"
          value={failures.toLocaleString("en-IN")}
          hint={
            failures > 0
              ? "Worth a look if several share an address"
              : "None recorded"
          }
          icon="alert"
        />
        <StatCard
          label="Changes recorded"
          value={actions
            .filter((a) => !a.action.startsWith("login"))
            .reduce((sum, a) => sum + a.n, 0)
            .toLocaleString("en-IN")}
          hint="Creates, edits and deletions"
          icon="layers"
        />
      </div>

      <div className="mt-6 grid gap-3">
        <SearchField
          action="/admin/audit"
          defaultValue={sp.q}
          placeholder="Search by person or by what was changed"
          hidden={{
            action: sp.action,
            entity: sp.entity,
            from: sp.from,
            to: sp.to,
          }}
        />

        <FilterBar>
          <FilterLink href={href({ action: undefined })} active={!sp.action}>
            Everything
          </FilterLink>
          <FilterLink
            href={href({ action: "login,login-failed" })}
            active={sp.action === "login,login-failed"}
          >
            Sign-ins
          </FilterLink>
          {/*
            The remaining buttons come from the actions the log actually
            contains. A hard-coded list would mean a new kind of entry being
            recorded and never being filterable until somebody noticed — and
            the entries nobody expected are the ones this screen is for.
          */}
          {actions
            .filter((a) => !a.action.startsWith("login"))
            .map((a) => (
              <FilterLink
                key={a.action}
                href={href({ action: a.action })}
                active={sp.action === a.action}
              >
                {humanise(a.action)}
                <span className="text-[var(--office-faint)]"> {a.n}</span>
              </FilterLink>
            ))}
        </FilterBar>

        {/* A plain GET form, so the range is in the URL and can be shared. */}
        <form
          method="GET"
          action="/admin/audit"
          className="flex flex-wrap items-end gap-3 rounded-lg border border-[var(--office-line)] bg-[var(--office-surface)] px-4 py-3"
        >
          {sp.q ? <input type="hidden" name="q" value={sp.q} /> : null}
          {sp.action ? (
            <input type="hidden" name="action" value={sp.action} />
          ) : null}
          {sp.entity ? (
            <input type="hidden" name="entity" value={sp.entity} />
          ) : null}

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
              href="/admin/audit"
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
            { label: "When" },
            { label: "Who" },
            { label: "What happened" },
            { label: "Where from" },
          ]}
          empty={{
            title: filtered
              ? "Nothing matches those filters."
              : "Nothing recorded yet.",
            hint: filtered
              ? "Try a wider date range, or clear the filters."
              : "Sign-ins and changes appear here as they happen.",
          }}
        >
          {entries.map((entry) => (
            <Row key={entry.id}>
              <Cell label="When">
                <span className="text-13 whitespace-nowrap text-[var(--office-muted)]">
                  {when(entry.createdAt)}
                </span>
              </Cell>

              <Cell label="Who">
                {entry.actorEmail ? (
                  <span className="text-14">
                    {entry.actorEmail}
                    {/*
                      An entry with an email but no account id is a sign-in
                      attempt against an address that matches no account.
                      Saying so is the point of keeping it.
                    */}
                    {entry.actorUserId === null ? (
                      <span className="block text-12 text-[var(--office-muted)]">
                        No account with this address
                      </span>
                    ) : null}
                  </span>
                ) : (
                  <span className="text-13 text-[var(--office-muted)]">
                    The system
                  </span>
                )}
              </Cell>

              <Cell label="What happened">
                <Described entry={entry} />
              </Cell>

              <Cell label="Where from">
                <span className="text-13 text-[var(--office-muted)]">
                  {entry.ipAddress ?? "—"}
                </span>
                {entry.userAgent ? (
                  <span
                    className="block max-w-[18rem] truncate text-12 text-[var(--office-faint)]"
                    title={entry.userAgent}
                  >
                    {browser(entry.userAgent)}
                  </span>
                ) : null}
              </Cell>
            </Row>
          ))}
        </DataTable>

        {total > entries.length ? (
          <p className="text-13 mt-3 text-[var(--office-muted)]">
            Showing the most recent {entries.length} of{" "}
            {total.toLocaleString("en-IN")}. Narrow the dates to see further
            back.
          </p>
        ) : null}
      </div>
    </>
  );
}

/** The entry as a sentence, with the diff behind a disclosure. */
function Described({ entry }: { entry: Entry }) {
  const thing = entry.entityLabel ?? entry.entityId ?? entry.entity;
  const diff = entry.before ?? entry.after;

  if (entry.action === "login") {
    return <span className="text-14">Signed in</span>;
  }

  if (entry.action === "login-failed") {
    return (
      <span className="text-14 text-[var(--color-clay-ink)]">
        Sign-in failed
      </span>
    );
  }

  return (
    <span className="text-14">
      {humanise(entry.action)}{" "}
      <span className="text-[var(--office-muted)]">
        {singular(entry.entity)}
      </span>{" "}
      <span className="font-medium">{thing}</span>
      {diff ? (
        <details className="mt-1">
          <summary className="cursor-pointer text-12 text-[var(--office-muted)] underline-offset-4 hover:underline">
            What changed
          </summary>
          <pre className="mt-1 max-w-[32rem] overflow-x-auto rounded border border-[var(--office-line)] bg-[var(--office-sunken)] p-2 font-mono text-12">
            {JSON.stringify(
              { before: entry.before, after: entry.after },
              null,
              2,
            )}
          </pre>
        </details>
      ) : null}
    </span>
  );
}

/** `2026-12-21T09:41:58Z` -> `21 Dec, 09:41`. */
function when(iso: string): string {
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

/** `login-failed` -> `Login failed`, `tours` -> `Tours`. */
function humanise(value: string): string {
  const words = value.replace(/[-_]/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/**
 * `tours` -> `tour`.
 *
 * A crude trailing-s trim, which is right for every table name in this
 * database. It is worth being crude rather than reaching for a pluralisation
 * library: the input is a fixed set of names somebody chose, not arbitrary
 * English, and the failure mode of a wrong guess is one odd-looking word in a
 * log line.
 */
function singular(entity: string): string {
  if (entity.endsWith("ies")) return `${entity.slice(0, -3)}y`;
  if (entity.endsWith("s")) return entity.slice(0, -1);
  return entity;
}

/** The browser and platform out of a user-agent string, roughly. */
function browser(ua: string): string {
  const name = /Edg\//.test(ua)
    ? "Edge"
    : /OPR\//.test(ua)
      ? "Opera"
      : /Chrome\//.test(ua)
        ? "Chrome"
        : /Safari\//.test(ua)
          ? "Safari"
          : /Firefox\//.test(ua)
            ? "Firefox"
            : null;

  const platform = /Android/.test(ua)
    ? "Android"
    : /iPhone|iPad/.test(ua)
      ? "iOS"
      : /Mac OS X/.test(ua)
        ? "Mac"
        : /Windows/.test(ua)
          ? "Windows"
          : /Linux/.test(ua)
            ? "Linux"
            : null;

  if (!name && !platform) return ua.slice(0, 40);
  return [name, platform].filter(Boolean).join(" on ");
}
