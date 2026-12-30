import Link from "next/link";
import { cn } from "@/lib/cn";
import { Icon, type IconName } from "./icons";

/**
 * The office's shared parts.
 *
 * ## Why the admin has its own primitives
 *
 * The marketing site's components carry editorial type, generous spacing and
 * motion — correct for a page somebody is being persuaded by, wrong for a
 * table an operator reads forty times a day.
 *
 * They are also deliberately few. A design system for an internal tool is
 * work that never reaches a customer; five components that compose is enough
 * for every screen here.
 */

/* ===================================================================== */
/* Page furniture                                                        */
/* ===================================================================== */

export function PageHeading({
  title,
  intro,
  count,
  back,
  children,
}: {
  title: string;
  intro?: string;
  /** A short fact under the title: "47 tours · 3 in draft". */
  count?: string;
  back?: { href: string; label: string };
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-7">
      {back ? (
        <Link
          href={back.href}
          className="text-13 mb-3 inline-flex items-center gap-1 text-[var(--office-muted)] transition-colors hover:text-[var(--office-text)]"
        >
          <Icon name="chevron" size={16} className="rotate-180" />
          {back.label}
        </Link>
      ) : null}

      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          {/*
            A sans heading at 22px, not the marketing serif at 36. The serif
            is the brand's voice for persuading somebody; on a tool it reads
            as a magazine and costs a third of the screen before any data.
          */}
          <h1 className="text-22 font-medium tracking-[-0.01em] text-[var(--office-text)]">
            {title}
          </h1>
          {intro ? (
            <p className="mt-1.5 max-w-prose text-14 text-[var(--office-muted)]">
              {intro}
            </p>
          ) : null}
          {count ? (
            <p className="u-num text-13 mt-1.5 text-[var(--office-faint)]">
              {count}
            </p>
          ) : null}
        </div>
        {children ? (
          <div className="flex flex-wrap items-center gap-2">{children}</div>
        ) : null}
      </div>
    </div>
  );
}

/** A labelled band between groups of cards. */
export function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="u-label mt-9 mb-3 text-[11px] tracking-[0.1em] text-[var(--office-faint)] first:mt-0">
      {children}
    </h2>
  );
}

/* ===================================================================== */
/* Numbers                                                               */
/* ===================================================================== */

/**
 * One figure, and the least context that makes it mean something.
 *
 * ## Why the prose went
 *
 * These cards each carried a sentence — "messages nobody has opened",
 * "payments recorded, refunds netted off". Eight of them stacked meant eight
 * lines of explanation competing with eight numbers, and the card grew to
 * 130px to hold it. The number is the content; `hint` is one short clause,
 * and anything longer belongs in the screen it links to.
 *
 * ## Why `tone` is not just a colour
 *
 * `attention` renders an icon as well as the warm colour. Colour alone would
 * make "something needs doing" invisible to a colour-blind operator and in a
 * greyscale screenshot — and these are exactly the figures somebody scans
 * for.
 */
export function StatCard({
  href,
  label,
  value,
  hint,
  icon,
  tone = "plain",
}: {
  href?: string;
  label: string;
  value: string;
  hint?: string;
  icon?: IconName;
  tone?: "plain" | "attention";
}) {
  /* Only warn when there is actually something to act on. */
  const warn = tone === "attention" && value !== "0" && value !== "₹0";

  const body = (
    <>
      <div className="flex items-center gap-2">
        {icon ? (
          <Icon
            name={icon}
            size={16}
            className={
              warn
                ? "text-[var(--color-clay-ink)]"
                : "text-[var(--office-faint)]"
            }
          />
        ) : null}
        <span className="u-label text-[11px] tracking-[0.08em] text-[var(--office-faint)]">
          {label}
        </span>
        {warn ? (
          <Icon
            name="alert"
            size={14}
            className="ml-auto text-[var(--color-clay-ink)]"
          />
        ) : null}
      </div>

      <p
        className={cn(
          "u-num mt-2 text-28 leading-none tracking-[-0.02em]",
          warn ? "text-[var(--color-clay-ink)]" : "text-[var(--office-text)]",
        )}
      >
        {value}
      </p>

      {hint ? (
        <p className="mt-1.5 text-12 text-[var(--office-faint)]">{hint}</p>
      ) : null}
    </>
  );

  const className = cn(
    "block rounded-lg border bg-[var(--office-surface)] p-4 transition-colors",
    warn ? "border-[var(--color-clay)]" : "border-[var(--office-line)]",
    href && "cursor-pointer hover:border-[var(--office-line-strong)]",
  );

  /* A plain div when there is nowhere to go. A card that looks clickable and
     is not is worse than one that never looked clickable. */
  return href ? (
    <Link href={href} className={className}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}

/* ===================================================================== */
/* Tables                                                                */
/* ===================================================================== */

/**
 * A data table that becomes a list of cards on a narrow screen.
 *
 * ## Why not a horizontally scrolling table
 *
 * That is the usual answer and it is a bad one for this content: the first
 * column is the identifier, so scrolling right to read a status hides *which
 * record it belongs to*. On a phone each row becomes a block with its own
 * labels, readable with no horizontal scrolling at all.
 *
 * Implemented with one set of markup and CSS, not two rendered trees — a
 * second copy behind `hidden md:block` doubles the DOM and makes every row
 * announce itself twice to a screen reader.
 *
 * ## Density
 *
 * Rows are `--office-row` (44px). The previous version stacked a title, a
 * slug and a "view" link in each cell and came out at 97px, which showed six
 * of forty-seven tours on a 900px screen. Secondary text now sits inline and
 * muted beside the primary, so a row is one line.
 */
export function DataTable({
  columns,
  children,
  empty,
}: {
  /** `{ label, numeric? }` — numeric columns right-align, header included. */
  columns: { label: string; numeric?: boolean }[];
  children: React.ReactNode;
  empty?: { title: string; hint?: string };
}) {
  const isEmpty =
    !children || (Array.isArray(children) && children.length === 0);

  if (isEmpty) {
    return (
      <div className="rounded-lg border border-dashed border-[var(--office-line-strong)] bg-[var(--office-surface)] px-6 py-14 text-center">
        <p className="text-16 text-[var(--office-text)]">
          {empty?.title ?? "Nothing here yet."}
        </p>
        {empty?.hint ? (
          <p className="mx-auto mt-2 max-w-sm text-14 text-[var(--office-muted)]">
            {empty.hint}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-[var(--office-line)] bg-[var(--office-surface)]">
      <table className="w-full border-collapse text-14">
        <thead className="hidden md:table-header-group">
          <tr className="bg-[var(--office-sunken)]">
            {columns.map((c) => (
              <th
                key={c.label}
                scope="col"
                className={cn(
                  "u-label border-b border-[var(--office-line)] px-4 py-2.5 text-[11px] font-normal tracking-[0.08em] text-[var(--office-faint)]",
                  c.numeric ? "text-right" : "text-left",
                )}
              >
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function Row({ children }: { children: React.ReactNode }) {
  return (
    <tr
      className={cn(
        "block border-b border-[var(--office-line)] last:border-0 md:table-row",
        "transition-colors md:hover:bg-[var(--office-sunken)]",
        "py-2 md:py-0",
      )}
    >
      {children}
    </tr>
  );
}

export function Cell({
  label,
  children,
  numeric,
  tight,
}: {
  /** Repeated as the row's own label on a narrow screen. */
  label: string;
  children: React.ReactNode;
  numeric?: boolean;
  /** For action cells, which should not stretch the row. */
  tight?: boolean;
}) {
  return (
    <td
      className={cn(
        "block px-4 py-1 align-middle md:table-cell md:py-0",
        "md:h-[var(--office-row)]",
        numeric && "md:text-right",
        tight && "md:w-px md:whitespace-nowrap",
      )}
    >
      {/*
        The column name, shown only where the header row is hidden.
        `aria-hidden` because the real header is still in the DOM and
        associated with the cell — without it every value is announced with
        its label twice.
      */}
      <span
        aria-hidden="true"
        className="u-label mr-2 inline-block min-w-24 text-[11px] text-[var(--office-faint)] md:hidden"
      >
        {label}
      </span>
      <span className={cn(numeric && "u-num")}>{children}</span>
    </td>
  );
}

/**
 * The first cell of a row: a name, with its secondary text beside it.
 *
 * Inline rather than on a second line. Stacked, it doubled every row's
 * height for information most people never read — the slug matters when you
 * are looking for one specific record, which is what search is for.
 */
export function NameCell({
  label,
  title,
  secondary,
  href,
}: {
  label: string;
  title: string;
  secondary?: string | null;
  href?: string;
}) {
  return (
    <Cell label={label}>
      <span className="flex min-w-0 items-baseline gap-2">
        {href ? (
          <Link
            href={href}
            className="truncate font-medium text-[var(--office-text)] underline decoration-transparent underline-offset-4 transition-colors hover:decoration-[var(--office-line-strong)]"
          >
            {title}
          </Link>
        ) : (
          <span className="truncate text-[var(--office-text)]">{title}</span>
        )}
        {secondary ? (
          <span className="truncate text-12 text-[var(--office-faint)]">
            {secondary}
          </span>
        ) : null}
      </span>
    </Cell>
  );
}

/* ===================================================================== */
/* Status                                                                */
/* ===================================================================== */

/**
 * A status word, coloured by what it means rather than by its name.
 *
 * Grouped by whether somebody has to act: things waiting are warm, things
 * settled are quiet, things that went wrong are clay. A per-status palette
 * would mean choosing a colour for every status ever added, and the only
 * distinction that matters is this one.
 *
 * The dot is not decoration — it is the second channel, so the three groups
 * are still distinguishable without colour.
 */
export function StatusPill({ status }: { status: string }) {
  const waiting = ["new", "pending-payment", "draft", "submitted"];
  const bad = ["lost", "cancelled", "rejected", "expired", "archived"];

  const kind = waiting.includes(status)
    ? "waiting"
    : bad.includes(status)
      ? "bad"
      : "done";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-12 whitespace-nowrap",
        kind === "waiting" &&
          "border-[var(--color-marigold)] bg-[var(--color-butter)] text-[var(--color-marigold-ink)]",
        kind === "bad" &&
          "border-[var(--color-clay)] bg-[var(--color-blush)] text-[var(--color-clay-ink)]",
        kind === "done" &&
          "border-[var(--office-line)] bg-[var(--office-sunken)] text-[var(--office-muted)]",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "size-1.5 rounded-full",
          kind === "waiting" && "bg-[var(--color-marigold-ink)]",
          kind === "bad" && "bg-[var(--color-clay-ink)]",
          kind === "done" && "bg-[var(--office-faint)]",
        )}
      />
      {status.replace(/[-_]/g, " ")}
    </span>
  );
}

/* ===================================================================== */
/* States                                                                */
/* ===================================================================== */

/**
 * Shown when an API call fails.
 *
 * It names the failure and does not pretend the screen is empty. "No bookings
 * yet" when the API is merely unreachable is the most expensive wrong message
 * an office tool can show, because somebody acts on it.
 */
/**
 * Something did not load.
 *
 * ## Why `details` is shown and not just `message`
 *
 * The API answers a rejected query with a summary — "Some of the values sent
 * were not valid" — and a `details` map saying *which* value and *why*: `{ to:
 * "The end of the range is before its start." }`. Showing only the summary
 * turns a precise, fixable complaint into a vague one, which is how somebody
 * ends up reloading a screen that will never load until they change the date
 * they cannot see is wrong.
 *
 * So the details are listed underneath, keyed by the thing they are about.
 * They come from the API's own validator, not from anything the browser sent,
 * and they are rendered as text.
 */
export function LoadError({
  what,
  message,
  details,
}: {
  what: string;
  message: string;
  /** From `result.error.details` — field name to the reason. */
  details?: Record<string, string>;
}) {
  const reasons = Object.entries(details ?? {});

  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-lg border border-[var(--color-clay)] bg-[var(--color-blush)] px-5 py-4"
    >
      <Icon
        name="alert"
        size={20}
        className="mt-0.5 text-[var(--color-clay-ink)]"
      />
      <div className="text-14">
        <p>
          <strong className="font-medium">Could not load {what}.</strong>{" "}
          <span className="text-[var(--office-muted)]">{message}</span>
        </p>

        {reasons.length > 0 ? (
          <ul className="text-13 mt-2 grid gap-1 text-[var(--office-muted)]">
            {reasons.map(([field, reason]) => (
              <li key={field}>
                <span className="font-medium text-[var(--office-text)]">
                  {humaniseField(field)}:
                </span>{" "}
                {reason}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  );
}

/** `to` -> `To`, `startDate` -> `Start date`. */
function humaniseField(field: string): string {
  const words = field
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[-_]/g, " ")
    .toLowerCase()
    .trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/* ===================================================================== */
/* Filters                                                               */
/* ===================================================================== */

/**
 * A filter as a link, not a client-side toggle.
 *
 * Each filter is a URL, which makes a filtered view something an operator can
 * bookmark, send to a colleague, or reach from a dashboard tile. It also
 * means these screens need no JavaScript to filter at all.
 */
export function FilterBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-x-1.5 gap-y-2 rounded-lg border border-[var(--office-line)] bg-[var(--office-surface)] px-2 py-2">
      {children}
    </div>
  );
}

export function FilterLink({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "text-13 min-h-8 cursor-pointer rounded-md px-2.5 py-1.5 transition-colors",
        active
          ? "bg-[var(--office-accent)] text-[var(--office-accent-on)]"
          : "text-[var(--office-muted)] hover:bg-[var(--office-sunken)] hover:text-[var(--office-text)]",
      )}
    >
      {children}
    </Link>
  );
}

/** The search box inside a `FilterBar`. A GET form, so the term lands in the URL. */
export function SearchField({
  action,
  defaultValue,
  placeholder,
  hidden,
}: {
  action: string;
  defaultValue?: string;
  placeholder?: string;
  /** Filters to preserve while searching. */
  hidden?: Record<string, string | undefined>;
}) {
  return (
    <form
      method="GET"
      action={action}
      className="ml-auto flex items-center gap-1.5"
    >
      {Object.entries(hidden ?? {}).map(([name, value]) =>
        value ? (
          <input key={name} type="hidden" name={name} value={value} />
        ) : null,
      )}
      <label htmlFor="q" className="sr-only">
        Search
      </label>
      <div className="relative">
        <Icon
          name="search"
          size={16}
          className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-[var(--office-faint)]"
        />
        <input
          id="q"
          name="q"
          type="search"
          defaultValue={defaultValue ?? ""}
          placeholder={placeholder}
          className="text-13 min-h-8 w-48 rounded-md border border-[var(--office-line-strong)] bg-[var(--office-surface)] py-1 pr-2.5 pl-8 text-[var(--office-text)] placeholder:text-[var(--office-faint)] sm:w-60"
        />
      </div>
      <button
        type="submit"
        className="text-13 min-h-8 cursor-pointer rounded-md border border-[var(--office-line-strong)] px-2.5 text-[var(--office-muted)] transition-colors hover:border-[var(--office-text)] hover:text-[var(--office-text)]"
      >
        Search
      </button>
    </form>
  );
}
