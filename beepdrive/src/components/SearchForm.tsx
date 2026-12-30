import { DateField } from "@/components/DateField";
import { KindLabel } from "@/components/KindLabel";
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
  return (
    <form
      action="/fleet"
      method="get"
      className={
        compact
          ? "grid gap-3 sm:grid-cols-2 xl:grid-cols-[1.25fr_1fr_1fr_auto]"
          : "grid gap-3"
      }
    >
      <div
        className={
          compact
            ? "sm:col-span-2 xl:col-span-1"
            : "grid grid-cols-[1fr_auto] gap-3"
        }
      >
        <label className="border-line hover:border-line-strong relative flex h-16 w-full items-center gap-3 rounded-[1.1rem] border bg-paper px-4 transition-colors focus-within:border-ink">
          <span aria-hidden="true" className="shrink-0 text-ink-soft">
            <ScooterIcon />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[0.68rem] leading-none font-semibold tracking-[0.14em] text-ink-faint uppercase">
              Bike
            </span>
            <span className="text-15 mt-1.5 block truncate leading-tight font-medium text-ink">
              {/* What the select shows; the select itself sits over the box. */}
              <KindLabel kinds={kinds} value={defaults.kind} />
            </span>
          </span>
          <span aria-hidden="true" className="shrink-0 text-ink-soft">
            <ChevronIcon />
          </span>
          <select
            name="kind"
            defaultValue={defaults.kind ?? ""}
            aria-label="Kind of bike"
            className="absolute inset-0 size-full cursor-pointer appearance-none opacity-0"
          >
            <option value="">Any bike</option>
            {CATEGORIES.filter((c) => kinds.includes(c.value)).map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </label>

        {compact ? null : <SearchButton />}
      </div>

      <div className={compact ? "contents" : "grid grid-cols-2 gap-3"}>
        <DateField
          name="from"
          label="Pickup"
          min={today}
          defaultValue={defaults.from}
        />
        <DateField
          name="to"
          label="Return"
          min={today}
          defaultValue={defaults.to}
        />
      </div>

      {compact ? (
        <div className="sm:col-span-2 xl:col-span-1">
          <SearchButton wide />
        </div>
      ) : null}
    </form>
  );
}

function SearchButton({ wide = false }: { wide?: boolean }) {
  return (
    <button
      type="submit"
      className={`press inline-flex h-16 items-center justify-center gap-2 rounded-[1.1rem] bg-[var(--color-beep)] whitespace-nowrap text-night shadow-[0_0_34px_-8px_var(--color-beep)] hover:bg-ink hover:text-paper ${wide ? "text-15 w-full px-7 font-semibold" : "w-16"}`}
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
