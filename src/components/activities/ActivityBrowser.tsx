"use client";

import { useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import { ACTIVITY_BANDS, ACTIVITY_CATEGORIES } from "@/content/activities";
import type { Activity } from "@/content/types";
import { ActivityTile } from "./ActivityTile";

/** Which length band an activity falls in, by its hours. */
function bandOf(activity: Activity): string {
  let floor = 0;
  for (const band of ACTIVITY_BANDS) {
    if (activity.durationHours > floor && activity.durationHours <= band.max) {
      return band.id;
    }
    floor = band.max;
  }
  return ACTIVITY_BANDS[ACTIVITY_BANDS.length - 1]?.id ?? "";
}

/**
 * Every activity, as square cards four to a row (two on a phone), with two
 * rows of filters above: what kind of thing, and how long it takes. A filter
 * appears only if something matches it, so the grid can never empty.
 */
export function ActivityBrowser({ activities }: { activities: Activity[] }) {
  const [kind, setKind] = useState<string>("all");
  const [length, setLength] = useState<string>("all");

  const kinds = useMemo(
    () =>
      ACTIVITY_CATEGORIES.filter((c) =>
        activities.some((a) => a.category === c.id),
      ),
    [activities],
  );
  const lengths = useMemo(
    () =>
      ACTIVITY_BANDS.filter((b) => activities.some((a) => bandOf(a) === b.id)),
    [activities],
  );

  const shown = activities.filter(
    (a) =>
      (kind === "all" || a.category === kind) &&
      (length === "all" || bandOf(a) === length),
  );

  return (
    <div>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Chips
          label="Kind"
          value={kind}
          onChange={setKind}
          options={[
            { id: "all", label: "Everything" },
            ...kinds.map((k) => ({ id: k.id, label: k.label })),
          ]}
        />
        <Chips
          label="Length"
          value={length}
          onChange={setLength}
          options={[
            { id: "all", label: "Any length" },
            ...lengths.map((b) => ({ id: b.id, label: b.label })),
          ]}
        />
      </div>

      <p role="status" className="u-label mt-6 text-ink-faint">
        {shown.length} {shown.length === 1 ? "thing to do" : "things to do"}
      </p>

      {shown.length > 0 ? (
        <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
          {shown.map((activity, index) => (
            <li key={activity.slug}>
              <ActivityTile activity={activity} priority={index < 4} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-6 max-w-prose text-16 text-ink-soft">
          Nothing is both of those at once. Take one filter off to see more.
        </p>
      )}
    </div>
  );
}

function Chips({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
  options: { id: string; label: string }[];
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="-mx-[var(--gutter)] flex scrollbar-none gap-2 overflow-x-auto px-[var(--gutter)] pb-1 sm:mx-0 sm:flex-wrap sm:px-0"
    >
      {options.map((option) => {
        const active = option.id === value;
        return (
          <button
            key={option.id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.id)}
            className={cn(
              "min-h-11 shrink-0 cursor-pointer rounded-full border px-4 text-14 whitespace-nowrap transition-colors duration-[var(--dur-micro)] ease-brand",
              active
                ? "border-ink bg-ink text-paper"
                : "border-[var(--ink-hairline-strong)] text-ink-soft hover:border-ink hover:text-ink",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
