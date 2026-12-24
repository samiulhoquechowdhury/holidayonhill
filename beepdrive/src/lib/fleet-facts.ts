import type { Bike, Category } from "./fleet";

/**
 * Every figure the homepage states, worked out from the fleet.
 *
 * ## Why one function and not arithmetic in each section
 *
 * The layout this site follows is full of numbers — ratings, counts, "from"
 * prices, a discount. Ours are all derived, never typed, so that a price
 * changed in the admin changes every place it is quoted and none of them can
 * quietly become untrue. Putting the derivation in one place means the hero,
 * the rate card, the stats row and the FAQ cannot disagree about what the
 * cheapest bike costs.
 *
 * Every field is null when the fleet cannot answer it — an empty fleet, or
 * no bike with a weekly rate — and every caller hides the claim rather than
 * printing a zero.
 */
export type FleetFacts = {
  models: number;
  machines: number;
  cheapest: Bike | null;
  /** Lowest day rate per category, for "Royal Enfields from …". */
  fromByCategory: Partial<Record<Category, number>>;
  minWeek: number | null;
  minMonth: number | null;
  /**
   * The best saving a weekly rate gives against seven day rates, as a whole
   * percentage. "Up to" is honest only because this is the maximum.
   */
  bestWeeklySaving: number | null;
  /** A bike with all three rates, for the day / week / month ladder. */
  ladder: Bike | null;
  deposit: { min: number; max: number } | null;
  /** Kilometre allowance range among bikes that have one. */
  km: { min: number; max: number } | null;
  anyUnlimitedKm: boolean;
  minAge: number | null;
  /** The fewest helmets any bike goes out with. */
  helmets: number | null;
};

export function fleetFacts(fleet: Bike[]): FleetFacts {
  if (fleet.length === 0) {
    return {
      models: 0,
      machines: 0,
      cheapest: null,
      fromByCategory: {},
      minWeek: null,
      minMonth: null,
      bestWeeklySaving: null,
      ladder: null,
      deposit: null,
      km: null,
      anyUnlimitedKm: false,
      minAge: null,
      helmets: null,
    };
  }

  const cheapest = fleet.reduce((a, b) =>
    b.pricePerDay < a.pricePerDay ? b : a,
  );

  const fromByCategory: Partial<Record<Category, number>> = {};
  for (const bike of fleet) {
    const seen = fromByCategory[bike.category];
    if (seen === undefined || bike.pricePerDay < seen) {
      fromByCategory[bike.category] = bike.pricePerDay;
    }
  }

  const weekly = fleet.filter((b) => b.pricePerWeek !== null);
  const monthly = fleet.filter((b) => b.pricePerMonth !== null);

  const savings = weekly.map((b) =>
    Math.floor((1 - b.pricePerWeek! / (b.pricePerDay * 7)) * 100),
  );
  const bestWeeklySaving = savings.length ? Math.max(...savings) : null;

  /* The cheapest bike that has every rate, so the ladder shows one machine
   * all the way down rather than mixing a scooter's day rate with an
   * Enfield's month. */
  const ladder =
    fleet
      .filter((b) => b.pricePerWeek !== null && b.pricePerMonth !== null)
      .sort((a, b) => a.pricePerDay - b.pricePerDay)[0] ?? null;

  const deposits = fleet.map((b) => b.deposit);
  const allowances = fleet
    .map((b) => b.kmPerDayIncluded)
    .filter((k): k is number => k !== null);

  return {
    models: fleet.length,
    machines: fleet.reduce((n, b) => n + b.unitsTotal, 0),
    cheapest,
    fromByCategory,
    minWeek: weekly.length
      ? Math.min(...weekly.map((b) => b.pricePerWeek!))
      : null,
    minMonth: monthly.length
      ? Math.min(...monthly.map((b) => b.pricePerMonth!))
      : null,
    /* A "saving" of 0% is not an offer. */
    bestWeeklySaving:
      bestWeeklySaving !== null && bestWeeklySaving > 0
        ? bestWeeklySaving
        : null,
    ladder,
    deposit: { min: Math.min(...deposits), max: Math.max(...deposits) },
    km: allowances.length
      ? { min: Math.min(...allowances), max: Math.max(...allowances) }
      : null,
    anyUnlimitedKm: fleet.some((b) => b.kmPerDayIncluded === null),
    minAge: Math.min(...fleet.map((b) => b.minimumAge)),
    helmets: Math.min(...fleet.map((b) => b.helmetsIncluded)),
  };
}

/** Two → "Two". The numbers this is used for are small and countable. */
export function spelled(n: number): string {
  return (
    [
      "No",
      "One",
      "Two",
      "Three",
      "Four",
      "Five",
      "Six",
      "Seven",
      "Eight",
      "Nine",
    ][n] ?? String(n)
  );
}
