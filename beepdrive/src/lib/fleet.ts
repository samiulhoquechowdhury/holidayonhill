import { apiFetch } from "./api";

/**
 * The fleet, as the API describes it.
 *
 * A hand-written mirror of `rental_bikes` rather than a shared type, for the
 * same reason the main site duplicates its auth tables: the two packages
 * resolve different installs and the types do not unify across them. What
 * keeps it honest is that every field here is read from a real response — a
 * column renamed in the API shows up as `undefined` on the page rather than
 * as a type error, which is why the fleet page is checked against the live
 * API rather than only compiled.
 */
export type Bike = {
  id: string;
  slug: string;
  name: string;
  strapline: string;
  category: Category;

  /** Null for an electric, which has no displacement. */
  engineCc: number | null;
  transmission: "gear" | "automatic";
  fuel: "petrol" | "electric";
  mileageKmpl: number | null;
  seats: number;

  pricePerDay: number;
  pricePerHour: number | null;
  pricePerWeek: number | null;
  pricePerMonth: number | null;
  deposit: number;

  /** Null means unlimited, and the excess charge is null alongside it. */
  kmPerDayIncluded: number | null;
  excessKmCharge: number | null;

  minimumAge: number;
  experienceNote: string | null;
  helmetsIncluded: number;
  features: string[];
  /** Extra rows for "The machine", each "Label: value". Older API: absent. */
  specs?: string[];

  unitsTotal: number;
  heroAlt: string;
  image: string | null;
  gallery: string[];

  featured: boolean;
  status: "draft" | "published" | "archived";
  sortOrder: number;
};

export type Category =
  "scooter" | "commuter" | "cruiser" | "adventure" | "performance" | "electric";

/**
 * The categories, in the order they are shown.
 *
 * Cheapest and easiest first, which is also roughly the order of how many
 * people want each. A customer who needs a Himalayan knows it; a customer who
 * needs "something to get around on" should not have to scroll past three
 * 450s to find it.
 */
export const CATEGORIES: { value: Category; label: string; blurb: string }[] = [
  {
    value: "scooter",
    label: "Scooters",
    blurb: "Twist and go. No gears, no clutch, somewhere to put your bag.",
  },
  {
    value: "commuter",
    label: "Commuters",
    blurb: "Light, geared, and cheap to run all day.",
  },
  {
    value: "cruiser",
    label: "Cruisers",
    blurb: "Royal Enfields. Heavy, steady, and happiest on an open road.",
  },
  {
    value: "adventure",
    label: "Adventure",
    blurb: "For the roads that stop being roads.",
  },
  {
    value: "performance",
    label: "Performance",
    blurb: "Faster, and not a first bike.",
  },
  {
    value: "electric",
    label: "Electric",
    blurb: "Silent, cheap to charge, and fine for a day in the city.",
  },
];

export function categoryLabel(value: Category): string {
  return CATEGORIES.find((c) => c.value === value)?.label ?? value;
}

/** Every published bike, cheapest first within the office's own order. */
export async function getFleet() {
  return apiFetch<Bike[]>("/rental-bikes?status=published&limit=100");
}

export async function getBike(slug: string) {
  return apiFetch<Bike>(`/rental-bikes/${encodeURIComponent(slug)}`);
}

/** What is free for a window, and what it costs. Open; no session needed. */
export type Availability = {
  slug: string;
  name: string;
  unitsTotal: number;
  unitsAvailable: number;
  days: number;
  total: number;
  deposit: number;
  /** With nothing free: when a window this long next is. Null if unknown. */
  nextFreeAt: string | null;
  reason: AwayReason | null;
};

/** Why a bike is not free, in the site's words. Never the office's note. */
export type AwayReason = "booked" | "service" | "repair" | "reserved" | "other";

/** Whether each bike is free right now, and if not, from when. */
export type BikeStatus = {
  slug: string;
  unitsTotal: number;
  unitsFree: number;
  nextFreeAt: string | null;
  reason: AwayReason | null;
};

/** Live status of the whole fleet, keyed by slug. Empty if the API fails. */
export async function getStatus(): Promise<Map<string, BikeStatus>> {
  const result = await apiFetch<BikeStatus[]>("/rentals/status");
  return new Map(result.ok ? result.data.map((s) => [s.slug, s]) : []);
}

export async function getAvailability(startsAt: string, endsAt: string) {
  const params = new URLSearchParams({ startsAt, endsAt });
  return apiFetch<Availability[]>(`/rentals/availability?${params}`);
}

/** `₹1,400` — the Indian grouping, which is not the default one. */
export function rupees(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

/**
 * What the fleet page says a bike costs per day.
 *
 * The weekly and monthly rates are shown as what they work out to per day,
 * because "₹8,400 a week" is a number somebody has to divide before they can
 * compare it with anything.
 */
export function perDayFromWeek(bike: Bike): number | null {
  if (bike.pricePerWeek === null) return null;
  return Math.round(bike.pricePerWeek / 7);
}
