import "server-only";

import { cache } from "react";
import { pool } from "@/lib/db";
import type { ItineraryDay, MealPlan, StateSlug } from "@/content/types";
import type {
  PlaceOptions,
  StayOption,
  TransferOption,
} from "@/content/day-options";
import type { Route } from "@/content/routes";
import type { LocalGuide } from "@/content/local-guide";

/**
 * Reading the trip planner's inputs out of Postgres.
 *
 * Separate from `content-db` because it answers a different question. That
 * module serves pages: a published tour, read and rendered. This one serves
 * `planTrip`, which assembles an itinerary out of a route, a library of days,
 * the options at each place and the fleet. Nothing here has a page of its
 * own; it is all raw material.
 *
 * Why it is worth moving at all: these rows are the planner's prices. A stay
 * supplement, an activity price, a vehicle surcharge and the length a route
 * can fill are the numbers a traveller is quoted, and until now the only way
 * to change one was a deploy. The admin has a Planner section; this is what
 * makes it mean something.
 *
 * Everything is `cache()`d, so one planned trip -- which touches the route,
 * the day library, every place on it and the fleet -- makes one query per
 * table rather than one per lookup.
 */

type Row = Record<string, unknown>;

/* --------------------------------------------------------------------- */
/* Places: where a traveller sleeps and what they do                      */
/* --------------------------------------------------------------------- */

/**
 * Every place's options, keyed by place name, including the generic fallback
 * under the reserved key `"*"`.
 *
 * The table has a `transfers` column that is empty in every row and stays
 * unread: transfers are not a property of a place but of the party's size,
 * and come from `vehiclesForParty` against the fleet.
 */
export const getPlaceOptions = cache(
  async (): Promise<Record<string, PlaceOptions>> => {
    const { rows } = await pool.query(
      `
      select p.place, p.stays, p.activities
      from place_options p
      where p.status = 'published'
      order by p.place
      `,
    );
    const map: Record<string, PlaceOptions> = {};
    for (const row of rows) {
      map[row.place as string] = {
        stays: (row.stays ?? []) as StayOption[],
        activities: (row.activities ?? []) as PlaceOptions["activities"],
      };
    }
    return map;
  },
);

/** The fallback shown for a place with nothing written for it. */
const EMPTY: PlaceOptions = { stays: [], activities: [] };

export async function optionsForPlace(
  place: string | null,
): Promise<PlaceOptions> {
  const map = await getPlaceOptions();
  if (!place) return map["*"] ?? EMPTY;
  return map[place] ?? map["*"] ?? EMPTY;
}

/* --------------------------------------------------------------------- */
/* Stays, looked up on their own                                          */
/* --------------------------------------------------------------------- */

/**
 * Every stay flattened and keyed by id, with the place it belongs to.
 *
 * Built by walking the places rather than kept as a second list, exactly as
 * the content file did: a hand-kept index of sixty-six rooms is one that goes
 * stale the first time somebody adds a lodge.
 */
const stayIndex = cache(
  async (): Promise<Map<string, { stay: StayOption; place: string }>> => {
    const map = await getPlaceOptions();
    const index = new Map<string, { stay: StayOption; place: string }>();
    for (const [place, options] of Object.entries(map)) {
      /* The generic fallback's stays belong to no place. */
      const belongsTo = place === "*" ? "" : place;
      for (const stay of options.stays) {
        if (!index.has(stay.id)) index.set(stay.id, { stay, place: belongsTo });
      }
    }
    return index;
  },
);

export async function getStayById(id: string) {
  return (await stayIndex()).get(id);
}

export async function getAllStays() {
  return [...(await stayIndex()).values()];
}

/* --------------------------------------------------------------------- */
/* What each class of room comes with                                     */
/* --------------------------------------------------------------------- */

export type StayAmenities = { label: string; items: string[]; note: string };

export const getStayAmenities = cache(
  async (): Promise<Record<string, StayAmenities>> => {
    const { rows } = await pool.query(
      `
      select a.key, a.label, a.items, a.note
      from amenities a
      order by a.group, a.sort_order, a.key
      `,
    );
    const map: Record<string, StayAmenities> = {};
    for (const row of rows) {
      map[row.key as string] = {
        label: row.label as string,
        items: (row.items ?? []) as string[],
        note: row.note as string,
      };
    }
    return map;
  },
);

/* --------------------------------------------------------------------- */
/* The gateway: where a trip is met and dropped                           */
/* --------------------------------------------------------------------- */

type Gateway = { pickups: TransferOption[]; drops: TransferOption[] };

export const getGatewayPoints = cache(
  async (): Promise<Record<string, Gateway>> => {
    const { rows } = await pool.query(
      `
      -- state is the state_slug enum; the key column is what the planner
      -- looks up by, and it already holds the slug.
      select g.key, g.data
      from gateway_points g
      where g.status = 'published'
      order by g.key
      `,
    );
    const map: Record<string, Gateway> = {};
    for (const row of rows) {
      const data = (row.data ?? {}) as Partial<Gateway>;
      map[row.key as string] = {
        pickups: data.pickups ?? [],
        drops: data.drops ?? [],
      };
    }
    return map;
  },
);

export async function gatewayFor(state: StateSlug): Promise<Gateway> {
  const map = await getGatewayPoints();
  return map[state] ?? { pickups: [], drops: [] };
}

/* --------------------------------------------------------------------- */
/* The day library                                                        */
/* --------------------------------------------------------------------- */

type DayTemplate = {
  title: string;
  summary: string;
  stay: string | null;
  meals: MealPlan;
  altitude?: number;
  distanceKm?: number;
  highlights: string[];
};

export const getDayTemplates = cache(
  async (): Promise<Record<string, DayTemplate>> => {
    const { rows } = await pool.query(
      `
      select d.key, d.title, d.summary, d.data
      from day_templates d
      where d.status = 'published'
      order by d.key
      `,
    );
    const map: Record<string, DayTemplate> = {};
    for (const row of rows) {
      const data = (row.data ?? {}) as Row;
      map[row.key as string] = {
        title: row.title as string,
        summary: row.summary as string,
        /*
         * `stay: null` is meaningful -- it is a departure day, where nobody
         * sleeps anywhere -- so it must survive the round trip rather than
         * being coalesced to a string.
         */
        stay: (data.stay ?? null) as string | null,
        meals: (data.meals ?? "breakfast") as MealPlan,
        altitude: data.altitude as number | undefined,
        distanceKm: data.distanceKm as number | undefined,
        highlights: (data.highlights ?? []) as string[],
      };
    }
    return map;
  },
);

/**
 * Numbers a sequence of place-days into a finished itinerary. The last day
 * always resolves its stay to null -- you are not sleeping anywhere on the
 * day you fly home.
 *
 * A key with no template is skipped rather than rendered empty: a route that
 * names a day the library no longer has is a content error, and a numbered
 * blank day in a traveller's itinerary is a worse way to report it than a
 * shorter trip.
 */
export async function buildItinerary(keys: string[]): Promise<ItineraryDay[]> {
  const templates = await getDayTemplates();
  const found = keys
    .map((key) => ({ key, template: templates[key] }))
    .filter((entry) => entry.template !== undefined);

  return found.map(({ template }, index) => {
    const isLast = index === found.length - 1;
    return {
      ...template,
      day: index + 1,
      stay: isLast ? null : template.stay,
      meals: (isLast ? "breakfast" : template.meals) as MealPlan,
      highlights: [...template.highlights],
    };
  });
}

/* --------------------------------------------------------------------- */
/* Routes                                                                 */
/* --------------------------------------------------------------------- */

export const getRoutes = cache(async (): Promise<Record<string, Route>> => {
  const { rows } = await pool.query(
    `
    select
      r.state::text as state,
      r.arrive, r.depart, r.legs, r.min_days, r.note
    from routes r
    where r.status = 'published'
    order by r.state
    `,
  );
  const map: Record<string, Route> = {};
  for (const row of rows) {
    map[row.state as string] = {
      state: row.state as StateSlug,
      arrive: row.arrive as Route["arrive"],
      depart: row.depart as Route["depart"],
      legs: (row.legs ?? []) as Route["legs"],
      minDays: row.min_days as number,
      note: row.note as string,
    };
  }
  return map;
});

export async function getRoute(state: StateSlug): Promise<Route | undefined> {
  return (await getRoutes())[state];
}

/**
 * The longest trip this route can fill without repeating itself: arrival,
 * every leg, departure.
 *
 * Computed, not stored. A stored copy would go stale the first time an admin
 * added a leg, and in the direction that matters -- capping a trip one day
 * short of the route it had just gained.
 */
export async function maxDaysFor(state: StateSlug): Promise<number> {
  const route = await getRoute(state);
  return route ? route.legs.length + 2 : 0;
}

/* --------------------------------------------------------------------- */
/* The "while you are there" panel                                        */
/* --------------------------------------------------------------------- */

export const getLocalGuides = cache(
  async (): Promise<Record<string, LocalGuide>> => {
    const { rows } = await pool.query(
      `
      select l.state::text as state, l.city, l.cafes, l.dinners
      from local_guides l
      where l.status = 'published'
      order by l.state
      `,
    );
    const map: Record<string, LocalGuide> = {};
    for (const row of rows) {
      map[row.state as string] = {
        city: row.city as string,
        cafes: (row.cafes ?? []) as LocalGuide["cafes"],
        dinners: (row.dinners ?? []) as LocalGuide["dinners"],
      };
    }
    return map;
  },
);

/** Null where nothing is written: the panel renders nothing for those states. */
export async function localGuideFor(
  state: StateSlug,
): Promise<LocalGuide | null> {
  return (await getLocalGuides())[state] ?? null;
}

/* --------------------------------------------------------------------- */
/* The fleet                                                              */
/* --------------------------------------------------------------------- */

type Vehicle = {
  id: string;
  name: string;
  blurb: string;
  price: number;
  image: string;
  seats: number;
};

export const getFleet = cache(async (): Promise<Vehicle[]> => {
  const { rows } = await pool.query(
    `
    select v.slug, v.name, v.blurb, v.seats, v.surcharge, v.image
    from vehicles v
    where v.status = 'published'
    order by v.sort_order, v.seats
    `,
  );
  return rows.map((row) => ({
    /* The content file's ids carried over as slugs, so this still resolves. */
    id: row.slug as string,
    name: row.name as string,
    blurb: row.blurb as string,
    price: row.surcharge as number,
    image: (row.image ?? "") as string,
    seats: row.seats as number,
  }));
});

/**
 * The vehicles a party of this size can be driven in, cheapest first.
 *
 * The cheapest vehicle that fits is always priced at zero -- it is what the
 * trip price covers -- so the recommendation never costs extra and every
 * option above it is visibly an upgrade.
 */
export async function vehiclesForParty(
  heads: number,
): Promise<TransferOption[]> {
  const fleet = await getFleet();
  if (fleet.length === 0) return [];

  const fits = fleet.filter((vehicle) => vehicle.seats >= Math.max(1, heads));
  // Above the largest vehicle we run, the party travels in two of them.
  const usable = fits.length > 0 ? fits : [fleet[fleet.length - 1]];
  const floor = usable[0].price;

  return usable.map((vehicle, index) => ({
    id: vehicle.id,
    name: vehicle.name,
    blurb: vehicle.blurb,
    price: Math.max(0, vehicle.price - floor),
    image: vehicle.image,
    recommended: index === 0,
  }));
}
