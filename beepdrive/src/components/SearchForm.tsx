import { CATEGORIES, type Category } from "@/lib/fleet";

/**
 * Kind of bike, and dates. Submits to the fleet page.
 *
 * ## Why this one is real
 *
 * The site this layout follows has a search box under its hero. On
 * BeepDrive it does something: it is a plain GET form to `/fleet`, which
 * filters by kind and asks the API which bikes are free for those dates and
 * what the hire costs. No JavaScript is involved — the browser builds the
 * URL — so it works on the oldest phone that can load the page, and the
 * result is a link somebody can send.
 *
 * ## Why there is no pickup-location field
 *
 * We deliver anywhere in the city, so location does not narrow anything:
 * the same bikes are available whether you are in Paltan Bazaar or at the
 * airport. Asking would be a field that filters nothing. The address is
 * asked on the booking form, where it is needed.
 */
export function SearchForm({
  kinds,
  today,
  defaults = {},
  compact = false,
}: {
  /** Only the kinds the fleet actually has. */
  kinds: Category[];
  /** India's date, `YYYY-MM-DD`, for `min`. */
  today: string;
  defaults?: { kind?: string; from?: string; to?: string };
  compact?: boolean;
}) {
  const box =
    "h-16 w-full rounded-[1.1rem] border border-line bg-canvas px-4 text-15 text-ink outline-offset-2 transition-colors hover:border-line-strong";

  return (
    <form
      action="/fleet"
      method="get"
      className={
        compact ? "grid gap-3 sm:grid-cols-[1.2fr_1fr_1fr_auto]" : "grid gap-3"
      }
    >
      <div
        className={
          compact
            ? "contents"
            : "border-line grid grid-cols-[1fr_auto] gap-3 rounded-[1.25rem] border p-2"
        }
      >
        <label className="relative block">
          <span className="sr-only">Kind of bike</span>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-ink-soft"
          >
            <ScooterIcon />
          </span>
          <select
            name="kind"
            defaultValue={defaults.kind ?? ""}
            className={`${box} appearance-none pr-10 pl-11 font-medium`}
          >
            <option value="">Any bike</option>
            {CATEGORIES.filter((c) => kinds.includes(c.value)).map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-ink-soft"
          >
            <ChevronIcon />
          </span>
        </label>

        {compact ? null : <SearchButton />}
      </div>

      <div className={compact ? "contents" : "grid grid-cols-2 gap-3"}>
        <label className="border-line bg-canvas hover:border-line-strong block rounded-[1.1rem] border px-4 pt-2.5 pb-2 transition-colors focus-within:border-[var(--color-beep)]">
          <span className="block text-12 font-semibold tracking-[0.14em] text-ink-faint uppercase">
            Pickup
          </span>
          <input
            type="date"
            name="from"
            min={today}
            defaultValue={defaults.from}
            className="text-15 h-7 w-full bg-transparent text-ink"
          />
        </label>
        <label className="border-line bg-canvas hover:border-line-strong block rounded-[1.1rem] border px-4 pt-2.5 pb-2 transition-colors focus-within:border-[var(--color-beep)]">
          <span className="block text-12 font-semibold tracking-[0.14em] text-ink-faint uppercase">
            Return
          </span>
          <input
            type="date"
            name="to"
            min={today}
            defaultValue={defaults.to}
            className="text-15 h-7 w-full bg-transparent text-ink"
          />
        </label>
      </div>

      {compact ? <SearchButton wide /> : null}
    </form>
  );
}

function SearchButton({ wide = false }: { wide?: boolean }) {
  return (
    <button
      type="submit"
      className={`press inline-flex h-16 items-center justify-center gap-2 rounded-[1.1rem] bg-[var(--color-beep)] text-night shadow-[0_0_34px_-8px_var(--color-beep)] hover:bg-ink hover:text-paper ${wide ? "text-15 px-7 font-semibold" : "w-16"}`}
    >
      <svg
        viewBox="0 0 24 24"
        className="size-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
      {wide ? "Find a bike" : <span className="sr-only">Find a bike</span>}
    </button>
  );
}

function ScooterIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="5.5" cy="17" r="2.5" />
      <circle cx="18.5" cy="17" r="2.5" />
      <path d="M8 17h6.5l2-6h-3M14 5h2l1.5 6M8 17l2-5h4" />
    </svg>
  );
}

function ChevronIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}
