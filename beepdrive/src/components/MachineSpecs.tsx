import type { Bike } from "@/lib/fleet";
import { categoryLabel, rupees } from "@/lib/fleet";

/**
 * "The machine" on a bike's page.
 *
 * Two layers, both edited in the admin's fleet form:
 *
 * - **The facts every bike has** — engine, gears, mileage, riders, helmets,
 *   age and kilometres — come from the bike's own columns, so they can never
 *   disagree with the price card or the booking rules that read the same
 *   columns. Each is a tile: the number large, what it means underneath.
 * - **Anything else** comes from the `specs` list, one "Label: value" per
 *   line — top speed, fuel tank, weight, seat height. The office adds a row
 *   when riders keep asking about something; no code change, no deploy.
 */
export function MachineSpecs({ bike }: { bike: Bike }) {
  const electric = bike.fuel === "electric" || bike.engineCc === null;
  const unlimited = bike.kmPerDayIncluded === null;

  const tiles: Tile[] = [
    {
      icon: <EngineIcon />,
      label: "Engine",
      value: electric ? "Electric" : `${bike.engineCc}cc`,
      note: electric ? "Battery and motor" : "Petrol",
    },
    {
      icon: <GearIcon />,
      label: "Gears",
      value: bike.transmission === "automatic" ? "Automatic" : "Geared",
      note:
        bike.transmission === "automatic"
          ? "Twist and go, no clutch"
          : "Clutch and gear lever",
    },
    {
      icon: <FuelIcon />,
      label: electric ? "Charging" : "Mileage",
      value:
        electric || bike.mileageKmpl === null
          ? "Wall socket"
          : `${bike.mileageKmpl} km/l`,
      note: electric ? "Charges at a normal plug" : "Manufacturer's figure",
    },
    {
      icon: <RoadIcon />,
      label: "Kilometres",
      value: unlimited ? "Unlimited" : `${bike.kmPerDayIncluded} a day`,
      note: unlimited
        ? "Ride as far as you like"
        : `Then ${rupees(bike.excessKmCharge ?? 0)} a km`,
    },
    {
      icon: <RiderIcon />,
      label: "Riders",
      value: bike.seats === 1 ? "Rider only" : `${bike.seats} seats`,
      note: bike.seats === 1 ? "No pillion" : "Rider and pillion",
    },
    {
      icon: <HelmetIcon />,
      label: "Helmets",
      value:
        bike.helmetsIncluded === 0 ? "Bring yours" : `${bike.helmetsIncluded}`,
      note:
        bike.helmetsIncluded === 0 ? "None supplied" : "Included in the hire",
    },
    {
      icon: <IdIcon />,
      label: "Minimum age",
      value: `${bike.minimumAge}+`,
      note: "With a valid licence",
    },
    {
      icon: <KindIcon />,
      label: "Kind",
      value: singular(categoryLabel(bike.category)),
      note: `${bike.unitsTotal} in the fleet`,
    },
  ];

  const extra = (bike.specs ?? [])
    .map((line) => {
      const at = line.indexOf(":");
      return at > 0
        ? { label: line.slice(0, at).trim(), value: line.slice(at + 1).trim() }
        : null;
    })
    .filter((row): row is { label: string; value: string } =>
      Boolean(row?.label && row.value),
    );

  return (
    <section aria-labelledby="machine" className="mt-14">
      <div className="flex items-end justify-between gap-4">
        <h2 id="machine" className="display text-[1.9rem]">
          The machine
        </h2>
        <p className="text-13 hidden text-ink-faint sm:block">
          {bike.name}, as it goes out
        </p>
      </div>

      <ul className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {tiles.map((tile) => (
          <li
            key={tile.label}
            className="border-line hover:border-line-strong flex flex-col rounded-[1.25rem] border bg-shell p-4 transition-colors"
          >
            <span className="grid size-9 place-items-center rounded-full bg-paper text-ink shadow-[0_1px_2px_rgb(16_24_20/0.08)]">
              {tile.icon}
            </span>
            <span className="mt-4 text-[0.68rem] font-semibold tracking-[0.12em] text-ink-faint uppercase">
              {tile.label}
            </span>
            <span className="tnum mt-1 font-[family-name:var(--font-display)] text-[1.2rem] leading-tight font-semibold tracking-[-0.02em]">
              {tile.value}
            </span>
            <span className="mt-0.5 text-12 text-ink-soft">{tile.note}</span>
          </li>
        ))}
      </ul>

      {extra.length > 0 ? (
        <div className="border-line mt-4 overflow-hidden rounded-[1.25rem] border">
          <p className="border-line border-b bg-shell px-5 py-3 text-[0.68rem] font-semibold tracking-[0.12em] text-ink-faint uppercase">
            More specs
          </p>
          {/* Hairlines from a 1px gap over the line colour, so any count of
              rows gets clean dividers with no doubled edge. */}
          <dl className="bg-line grid gap-px sm:grid-cols-2">
            {extra.map((row, i) => (
              <div
                key={`${row.label}-${i}`}
                className="flex items-baseline justify-between gap-4 bg-paper px-5 py-3.5"
              >
                <dt className="text-14 text-ink-soft">{row.label}</dt>
                <dd className="text-15 tnum text-right font-medium">
                  {row.value}
                </dd>
              </div>
            ))}
            {extra.length % 2 === 1 ? (
              <div aria-hidden="true" className="hidden bg-paper sm:block" />
            ) : null}
          </dl>
        </div>
      ) : null}
    </section>
  );
}

type Tile = {
  icon: React.ReactNode;
  label: string;
  value: string;
  note: string;
};

/** "Cruisers" → "Cruiser". The category list is plural; one bike is not. */
function singular(label: string) {
  return label.endsWith("s") ? label.slice(0, -1) : label;
}

/* Icons: one family, 1.7 stroke, 24 grid, drawn at 18px. */
function Svg({ children }: { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-[1.125rem]"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}
function EngineIcon() {
  return (
    <Svg>
      <path d="M4 10h2V8h4V6h4v2h3l2 3v5h-2v2h-4l-2-2H8v-2H6v-4H4z" />
      <path d="M2 11v4" />
    </Svg>
  );
}
function GearIcon() {
  return (
    <Svg>
      <circle cx="6" cy="6" r="2" />
      <circle cx="12" cy="6" r="2" />
      <circle cx="18" cy="6" r="2" />
      <circle cx="6" cy="18" r="2" />
      <circle cx="12" cy="18" r="2" />
      <path d="M6 8v8M12 8v8M18 8v4H6" />
    </Svg>
  );
}
function FuelIcon() {
  return (
    <Svg>
      <path d="M4 20V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v15M3 20h12M4 10h10" />
      <path d="M14 8h2a2 2 0 0 1 2 2v6a1.5 1.5 0 0 0 3 0V9l-3-3" />
    </Svg>
  );
}
function RoadIcon() {
  return (
    <Svg>
      <path d="M8 3 4 21M16 3l4 18M12 4v3M12 11v3M12 18v2" />
    </Svg>
  );
}
function RiderIcon() {
  return (
    <Svg>
      <circle cx="9" cy="7" r="3" />
      <path d="M3 21v-1a6 6 0 0 1 12 0v1" />
      <path d="M16 4a3 3 0 0 1 0 6M21 21v-1a6 6 0 0 0-4-5.6" />
    </Svg>
  );
}
function HelmetIcon() {
  return (
    <Svg>
      <path d="M3 15a9 9 0 0 1 18 0v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <path d="M12 15h9M12 6v9" />
    </Svg>
  );
}
function IdIcon() {
  return (
    <Svg>
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <circle cx="9" cy="11" r="2" />
      <path d="M6 16a3 3 0 0 1 6 0M15 10h3M15 14h3" />
    </Svg>
  );
}
function KindIcon() {
  return (
    <Svg>
      <circle cx="5.5" cy="17" r="2.5" />
      <circle cx="18.5" cy="17" r="2.5" />
      <path d="M8 17h6.5l2-6h-3M14 5h2l1.5 6M8 17l2-5h4" />
    </Svg>
  );
}
