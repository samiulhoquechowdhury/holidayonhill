/**
 * The office's icon set.
 *
 * ## Why these are hand-drawn and not a package
 *
 * The site ships no icon library, and adding one for an internal tool means a
 * dependency, a bundle, and a tree-shaking question for roughly a dozen
 * glyphs. `src/components/homestays/amenity-icons.tsx` already establishes
 * the pattern of inline SVG in this codebase; this follows it.
 *
 * ## One geometry for all of them
 *
 * 24×24 viewBox, 1.5 stroke, round caps and joins, `currentColor`. Mixed
 * stroke widths are the single most common reason an interface looks
 * unfinished, and they are invisible until you see two icons side by side.
 *
 * ## They are decorative by default
 *
 * Every icon here sits beside a visible text label, so it is `aria-hidden`
 * and the label carries the meaning. An icon used *without* a label — in an
 * icon-only button — needs an accessible name on the button, not on the icon.
 * The callers that do that pass their own `aria-label`.
 */

export type IconName =
  | "gauge"
  | "inbox"
  | "route"
  | "receipt"
  | "layers"
  | "users"
  | "external"
  | "pencil"
  | "logout"
  | "search"
  | "chevron"
  | "alert"
  | "rupee"
  | "calendar"
  | "check"
  | "archive"
  | "eye"
  | "eyeOff"
  | "car"
  | "bed"
  | "bike"
  | "ticket"
  | "compass"
  | "map"
  | "sun";

const PATHS: Record<IconName, React.ReactNode> = {
  /* Dashboard — a dial, because this screen is a read-out. */
  gauge: (
    <>
      <path d="M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z" />
      <path d="m13.4 10.6 3.6-3.6" />
      <path d="M3.5 18a9.5 9.5 0 1 1 17 0" />
    </>
  ),
  inbox: (
    <>
      <path d="M3 13h4l1.5 2.5h7L17 13h4" />
      <path d="M5.5 5h13l2.5 8v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-5l2.5-8Z" />
    </>
  ),
  route: (
    <>
      <circle cx="6" cy="5.5" r="2.5" />
      <circle cx="18" cy="18.5" r="2.5" />
      <path d="M8.5 5.5H14a3.5 3.5 0 0 1 0 7h-4a3.5 3.5 0 0 0 0 7h5.5" />
    </>
  ),
  receipt: (
    <>
      <path d="M5 3.5v17l2-1.4 2 1.4 2-1.4 2 1.4 2-1.4 2 1.4v-17H5Z" />
      <path d="M8.5 8.5h7M8.5 12h7M8.5 15h4" />
    </>
  ),
  layers: (
    <>
      <path d="m12 3 8.5 4.5L12 12 3.5 7.5 12 3Z" />
      <path d="m3.5 12 8.5 4.5 8.5-4.5" />
      <path d="m3.5 16.5 8.5 4.5 8.5-4.5" />
    </>
  ),
  users: (
    <>
      <circle cx="9.5" cy="8" r="3.25" />
      <path d="M3.5 20a6 6 0 0 1 12 0" />
      <path d="M16.5 5.2a3.25 3.25 0 0 1 0 5.6" />
      <path d="M18 14.3a6 6 0 0 1 2.5 4.9" />
    </>
  ),
  pencil: (
    <>
      {/* A nib and its stroke. Distinguishable from the others in greyscale,
          which the icon-only action column depends on. */}
      <path d="M4 20h4L19.5 8.5a2.12 2.12 0 0 0-3-3L5 17v3Z" />
      <path d="M15 6.5 18 9.5" />
    </>
  ),
  external: (
    <>
      <path d="M14 4h6v6" />
      <path d="M20 4 11 13" />
      <path d="M18 14.5V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h4.5" />
    </>
  ),
  logout: (
    <>
      <path d="M9.5 20H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h4.5" />
      <path d="M16 15.5 19.5 12 16 8.5" />
      <path d="M19.5 12H9" />
    </>
  ),
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m15.5 15.5 4.5 4.5" />
    </>
  ),
  chevron: <path d="m9 5 7 7-7 7" />,
  alert: (
    <>
      <path d="M12 8.5v5" />
      <path d="M12 17h.01" />
      <path d="M10.3 3.9 2.6 17.4A2 2 0 0 0 4.3 20.4h15.4a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
    </>
  ),
  rupee: (
    <>
      <path d="M7 4.5h10" />
      <path d="M7 9h10" />
      <path d="M13.5 4.5a4.5 4.5 0 0 1 0 9H7l8 6" />
    </>
  ),
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="1.5" />
      <path d="M3.5 10h17" />
      <path d="M8 3v4M16 3v4" />
    </>
  ),
  check: <path d="m5 12.5 4.5 4.5L19 7" />,
  archive: (
    <>
      <rect x="3.5" y="4" width="17" height="4.5" rx="1" />
      <path d="M5.5 8.5V19a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V8.5" />
      <path d="M10 12.5h4" />
    </>
  ),
  /* The fleet. A three-quarter van silhouette reads as "vehicle" at 18px in
     a way a side-on car does not. */
  car: (
    <>
      <path d="M3 13.5h18" />
      <path d="M5.5 13.5 7 7.2A1.6 1.6 0 0 1 8.6 6h6.8a1.6 1.6 0 0 1 1.6 1.2l1.5 6.3" />
      <path d="M3 13.5V18a.8.8 0 0 0 .8.8h1.7a.8.8 0 0 0 .8-.8v-1.2" />
      <path d="M21 13.5V18a.8.8 0 0 1-.8.8h-1.7a.8.8 0 0 1-.8-.8v-1.2" />
      <path d="M7 16.3h.01M17 16.3h.01" />
    </>
  ),
  bed: (
    <>
      <path d="M3 18V7" />
      <path d="M3 11.5h18V18" />
      <path d="M3 15h18" />
      <path d="M7.5 11.5V9.8a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v1.7" />
    </>
  ),
  bike: (
    <>
      <circle cx="5.5" cy="16.5" r="3" />
      <circle cx="18.5" cy="16.5" r="3" />
      <path d="M5.5 16.5 9.5 8h3.5l2.5 8.5" />
      <path d="M9 8h5" />
    </>
  ),
  ticket: (
    <>
      <path d="M3.5 8.5V6.6a1 1 0 0 1 1-1h15a1 1 0 0 1 1 1v1.9a2.2 2.2 0 0 0 0 7v1.9a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1v-1.9a2.2 2.2 0 0 0 0-7Z" />
      <path d="M12 6v2M12 11v2M12 16v2" />
    </>
  ),
  compass: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m14.8 9.2-1.4 4.2-4.2 1.4 1.4-4.2 4.2-1.4Z" />
    </>
  ),
  map: (
    <>
      <path d="M9 4.5 3.5 6.8V19.5L9 17.2l6 2.3 5.5-2.3V4.5L15 6.8 9 4.5Z" />
      <path d="M9 4.5v12.7M15 6.8v12.7" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M2.5 12h2M19.5 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4" />
    </>
  ),
  eye: (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="2.75" />
    </>
  ),
  eyeOff: (
    <>
      <path d="M4 4l16 16" />
      <path d="M9.9 5.9A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a16 16 0 0 1-3.3 3.9" />
      <path d="M6.6 7.9A16 16 0 0 0 2.5 12S6 18.5 12 18.5a9.5 9.5 0 0 0 3.4-.6" />
      <path d="M10.1 10.2a2.75 2.75 0 0 0 3.8 3.8" />
    </>
  ),
};

export function Icon({
  name,
  className,
  size = 18,
}: {
  name: IconName;
  className?: string;
  /** In pixels. The admin uses 14 (inline hints), 16, 18 (nav) and 20. */
  size?: 14 | 16 | 18 | 20 | 24;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      /*
       * Decorative: every icon in this admin sits next to a visible label.
       * Without this, a screen reader announces the graphic and then the
       * label, and every nav item is read twice.
       */
      aria-hidden="true"
      focusable="false"
      className={className}
      /* Keeps the glyph on the text baseline rather than sitting low. */
      style={{ flex: "none" }}
    >
      {PATHS[name]}
    </svg>
  );
}
