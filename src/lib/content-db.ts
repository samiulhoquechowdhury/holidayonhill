import "server-only";

import { cache } from "react";
import { pool } from "@/lib/db";
import { site } from "@/config/site";
import type {
  Tour,
  Homestay,
  Departure,
  TourType,
  StateSlug,
  MotorcycleTour,
  NEEvent,
  Activity,
  Destination,
  JournalPost,
  FaqItem,
  Policy,
} from "@/content/types";
import type { TourSummary } from "@/content/tours";
import { toTourSummary } from "@/content/tours";
import type { Cafe } from "@/content/cafes";
import type { DiningExperience } from "@/config/dining";
import type { Campsite } from "@/content/campsites";
/*
 * The bands are a product decision about how the day splits up, not data: the
 * boundaries are in the code and the admin does not edit them. Only the
 * activities they sort are rows.
 */
import { ACTIVITY_BANDS } from "@/content/activities";

/**
 * Reading the published catalogue out of Postgres.
 *
 * ## Why the public pages read the database and not the API
 *
 * The API is the **write** boundary: it holds the session checks, the
 * validators and the audit trail, and the admin goes through it for
 * everything. A public page needs none of that — it selects rows that are
 * already `published`.
 *
 * Putting the API in that path would make a Vercel build depend on a second
 * service being awake, and add a hop to every render for no gain. On the VPS
 * this is heading for, Next and Postgres sit on the same host, which settles
 * it: the shortest correct path is the direct one.
 *
 * This reverses what an earlier comment in `src/lib/db` claimed — that the
 * catalogue is reached through the API. That was right about writes and
 * wrong about reads.
 *
 * ## Why raw SQL and not Drizzle
 *
 * Drizzle would need the catalogue tables defined again in this package: the
 * two have separate `drizzle-orm` installs whose types do not unify, which is
 * the whole reason `src/lib/db/schema.ts` exists and is checked for drift.
 * Four auth tables were worth duplicating. Ten catalogue tables, with their
 * enums, arrays and JSONB columns, are not — that is a second schema to keep
 * in step, and it would drift.
 *
 * So: one SELECT per entity, mapped explicitly to the domain type. The
 * mapping is the contract, it is in one place, and a renamed column fails
 * loudly at the first query rather than quietly returning undefined.
 *
 * ## Why every function is `cache()`d
 *
 * One page render calls several accessors — `getTourBySlug`, then
 * `getRelatedTours`, which needs the whole list. React's `cache` dedupes
 * within a single request, so that is one query, not three. Across requests
 * it caches nothing, which is correct: the admin edits these rows and a page
 * must not serve last hour's price.
 */

/* --------------------------------------------------------------------- */
/* Tours                                                                  */
/* --------------------------------------------------------------------- */

/**
 * Every published tour, with its departures.
 *
 * Departures come back as JSON from a correlated subquery rather than a join:
 * a join would repeat each tour once per departure and the rows would have to
 * be regrouped in JavaScript. 47 tours with ~5 departures each is 235 rows to
 * fold back into 47 — work the database does better, and `json_agg` already
 * has the ordering.
 */
export const getTours = cache(async (): Promise<Tour[]> => {
  const { rows } = await pool.query(
    `
    select
      t.slug, t.title, t.strapline, t.region,
      -- Cast to text[] so node-postgres parses them.
      --
      -- states is state_slug[] and types is tour_type[]: arrays of custom
      -- enums. node-postgres ships parsers for the built-in array types
      -- only, so an unknown OID arrives as the raw literal "{assam}" --
      -- close enough to look right, then "states.some is not a function"
      -- at render time.
      t.states::text[] as states,
      t.types::text[] as types,
      t.nights, t.days, t.from_price, t.price_bands, t.single_supplement,
      t.intro, t.highlights, t.includes, t.excludes, t.itinerary,
      t.difficulty, t.group_size_max, t.starts_at, t.ends_at,
      t.requires_ilp, t.hero_alt, t.image, t.featured,
      coalesce(
        (
          select json_agg(
            json_build_object(
              'date', to_char(d.date, 'YYYY-MM-DD'),
              'endDate', to_char(d.end_date, 'YYYY-MM-DD'),
              'seatsLeft', d.seats_left,
              'perPerson', d.per_person,
              'wasPerPerson', d.was_per_person,
              'status', d.status
            )
            order by d.date
          )
          from departures d
          where d.tour_id = t.id
        ),
        '[]'::json
      ) as departures
    from tours t
    where t.status = 'published'
    order by t.sort_order, t.title
    `,
  );

  return rows.map(toTour);
});

export const getTourBySlug = cache(
  async (slug: string): Promise<Tour | undefined> => {
    /*
     * Served from the cached list rather than its own query. A detail page
     * almost always also renders related tours, so the list is needed anyway
     * — and at 47 rows the saving from a single-row query is smaller than the
     * second round trip it costs.
     */
    const tours = await getTours();
    return tours.find((t) => t.slug === slug);
  },
);

/* --------------------------------------------------------------------- */
/* Homestays                                                              */
/* --------------------------------------------------------------------- */

export const getHomestays = cache(async (): Promise<Homestay[]> => {
  const { rows } = await pool.query(
    `
    select
      h.slug, h.name, h.strapline, h.state, h.region, h.locality,
      h.lat, h.lng, h.from_price, h.max_guests, h.bedrooms,
      h.intro, h.body, h.host_name, h.host_story,
      h.amenities, h.house_rules, h.meals_included,
      h.rating, h.review_count, h.hero_alt, h.image, h.gallery,
      -- suitability is a custom enum array too. See the note on tours.
      h.suitability::text[] as suitability,
      h.featured, h.bookable,
      coalesce(
        (
          select json_agg(
            json_build_object(
              'name', r.name,
              'sleeps', r.sleeps,
              'perNight', r.per_night,
              'description', r.description,
              'amenities', r.amenities
            )
            order by r.sort_order
          )
          from homestay_rooms r
          where r.homestay_id = h.id
        ),
        '[]'::json
      ) as rooms
    from homestays h
    where h.status = 'published'
    order by h.sort_order, h.name
    `,
  );

  return rows.map(toHomestay);
});

export const getHomestayBySlug = cache(
  async (slug: string): Promise<Homestay | undefined> => {
    const houses = await getHomestays();
    return houses.find((h) => h.slug === slug);
  },
);

/* --------------------------------------------------------------------- */
/* Mapping                                                                */
/* --------------------------------------------------------------------- */

type Row = Record<string, unknown>;

/**
 * `null` from the database is `undefined` in the domain type.
 *
 * They are not interchangeable here. `Homestay.fromPrice` is optional and its
 * absence means "ask us" — a deliberate state the content contract documents
 * at length. Passing `null` through would make `fromPrice ?? …` behave the
 * same but `"fromPrice" in stay` behave differently, and a `0` would be a
 * published price no house ever quoted.
 */
function opt<T>(value: unknown): T | undefined {
  return value === null || value === undefined ? undefined : (value as T);
}

/** Postgres `numeric` comes back as a string; `integer` does not. */
function num(value: unknown): number {
  return typeof value === "string" ? Number(value) : (value as number);
}

function toTour(row: Row): Tour {
  return {
    slug: row.slug as string,
    title: row.title as string,
    strapline: row.strapline as string,
    states: (row.states ?? []) as Tour["states"],
    region: row.region as Tour["region"],
    types: (row.types ?? []) as Tour["types"],
    nights: num(row.nights),
    days: num(row.days),
    fromPrice: num(row.from_price),
    priceBands: (row.price_bands ?? []) as Tour["priceBands"],
    singleSupplement: opt<number>(row.single_supplement),
    intro: row.intro as string,
    highlights: (row.highlights ?? []) as string[],
    includes: (row.includes ?? []) as string[],
    excludes: (row.excludes ?? []) as string[],
    itinerary: (row.itinerary ?? []) as Tour["itinerary"],
    departures: ((row.departures ?? []) as Departure[]).map((d) => ({
      ...d,
      /* `was_per_person` is null far more often than it is set. */
      wasPerPerson: opt<number>(d.wasPerPerson),
    })),
    difficulty: row.difficulty as Tour["difficulty"],
    groupSizeMax: num(row.group_size_max),
    startsAt: row.starts_at as string,
    endsAt: row.ends_at as string,
    requiresILP: Boolean(row.requires_ilp),
    heroAlt: row.hero_alt as string,
    image: opt<string>(row.image),
    featured: Boolean(row.featured),
  };
}

function toHomestay(row: Row): Homestay {
  return {
    slug: row.slug as string,
    name: row.name as string,
    strapline: row.strapline as string,
    state: row.state as Homestay["state"],
    region: row.region as Homestay["region"],
    locality: row.locality as string,
    lat: num(row.lat),
    lng: num(row.lng),
    /* All four of these stay absent when absent. See `opt`. */
    fromPrice: opt<number>(row.from_price),
    maxGuests: opt<number>(row.max_guests),
    bedrooms: opt<number>(row.bedrooms),
    intro: row.intro as string,
    body: (row.body ?? []) as string[],
    hostName: opt<string>(row.host_name),
    hostStory: opt<string>(row.host_story),
    rooms: (row.rooms ?? []) as Homestay["rooms"],
    amenities: (row.amenities ?? []) as string[],
    houseRules: (row.house_rules ?? []) as string[],
    mealsIncluded: opt<Homestay["mealsIncluded"]>(row.meals_included),
    rating: opt<number>(row.rating),
    reviewCount: opt<number>(row.review_count),
    heroAlt: row.hero_alt as string,
    image: opt<string>(row.image),
    gallery: (row.gallery ?? []) as string[],
    suitability: (row.suitability ?? []) as Homestay["suitability"],
    bookable: Boolean(row.bookable),
    featured: Boolean(row.featured),
  };
}

/* --------------------------------------------------------------------- */
/* Derived views                                                          */
/* --------------------------------------------------------------------- */

/**
 * These were pure functions over an in-memory array in `src/content/*.ts`.
 * The logic is carried over unchanged — only the source moved — so a page
 * that swaps its import renders exactly what it rendered before. The
 * comparison probe that proved the rows match proves these too, since they
 * are the same filters over the same objects.
 *
 * They are not separately `cache()`d: each awaits `getTours()` or
 * `getHomestays()`, which already is, so a render that calls three of them
 * still issues one query.
 */

export async function getFeaturedTours(limit = 6): Promise<Tour[]> {
  return (await getTours()).filter((t) => t.featured).slice(0, limit);
}

export async function getTourSummaries(): Promise<TourSummary[]> {
  /*
   * `toTourSummary` is imported from the content module rather than
   * reimplemented. It is a pure mapping with a long comment explaining why
   * cards must not receive whole tours — 280kB of itineraries in the RSC
   * payload — and that reasoning should have exactly one home.
   */
  return (await getTours()).map(toTourSummary);
}

export async function getToursByType(type: TourType): Promise<Tour[]> {
  return (await getTours()).filter((t) => t.types.includes(type));
}

export async function getToursByState(state: string): Promise<Tour[]> {
  return (await getTours()).filter((t) =>
    t.states.includes(state as Tour["states"][number]),
  );
}

/** Related tours for a detail page: shares a state, is not the same tour. */
export async function getRelatedTours(
  slug: string,
  limit = 3,
): Promise<Tour[]> {
  const tours = await getTours();
  const tour = tours.find((t) => t.slug === slug);
  if (!tour) return [];
  return tours
    .filter(
      (t) => t.slug !== slug && t.states.some((s) => tour.states.includes(s)),
    )
    .slice(0, limit);
}

/** The lowest headline price in the catalogue, for "from" copy. */
export async function getLowestTourPrice(): Promise<number> {
  const tours = await getTours();
  /*
   * `Math.min()` of nothing is Infinity, which would render as "from ∞".
   * An empty catalogue is possible now in a way it was not when the list was
   * a literal — somebody can unpublish everything from the admin.
   */
  return tours.length ? Math.min(...tours.map((t) => t.fromPrice)) : 0;
}

/**
 * The houses we can actually put somebody in.
 *
 * Reads `homestays.bookable`, a column the office controls, rather than
 * membership of a hard-coded slug set. Bringing a house online is now an
 * edit in the admin, not a deploy.
 */
export async function getGuwahatiHomestays(): Promise<Homestay[]> {
  return (await getHomestays()).filter((h) => h.bookable);
}

/** Everything not yet open for booking, for the "coming soon" block. */
export async function getUpcomingHomestays(): Promise<Homestay[]> {
  return (await getHomestays()).filter((h) => !h.bookable);
}

export async function getFeaturedHomestays(limit = 4): Promise<Homestay[]> {
  return (await getHomestays()).filter((h) => h.featured).slice(0, limit);
}

export async function getHomestaysByState(
  state: StateSlug,
): Promise<Homestay[]> {
  return (await getHomestays()).filter((h) => h.state === state);
}

/** Homestays worth suggesting alongside a tour — anything in a state it crosses. */
export async function getHomestaysNear(
  states: StateSlug[],
  limit = 3,
): Promise<Homestay[]> {
  return (await getHomestays())
    .filter((h) => states.includes(h.state))
    .slice(0, limit);
}

/* --------------------------------------------------------------------- */
/* Motorcycle expeditions                                                 */
/* --------------------------------------------------------------------- */

/**
 * The expeditions share the `departures` table with the tours — a departure
 * belongs to one or the other, which is why both foreign keys are nullable
 * and why this subquery filters on `motorcycle_tour_id` rather than reusing
 * the tour one.
 */
export const getMotorcycleTours = cache(async (): Promise<MotorcycleTour[]> => {
  const { rows } = await pool.query(
    `
      select
        m.slug, m.title, m.strapline,
        -- See the note on getTours: custom enum arrays need the cast.
        m.states::text[] as states,
        m.region, m.nights, m.days, m.distance_km, m.max_altitude,
        m.from_price, m.pillion_price, m.intro, m.terrain, m.bikes,
        m.support_vehicle, m.highlights, m.includes, m.excludes,
        m.itinerary, m.difficulty, m.group_size_max, m.starts_at, m.ends_at,
        m.requires_ilp, m.riding_experience, m.hero_alt, m.image, m.featured,
        coalesce(
          (
            select json_agg(
              json_build_object(
                'date', to_char(d.date, 'YYYY-MM-DD'),
                'endDate', to_char(d.end_date, 'YYYY-MM-DD'),
                'seatsLeft', d.seats_left,
                'perPerson', d.per_person,
                'wasPerPerson', d.was_per_person,
                'status', d.status
              )
              order by d.date
            )
            from departures d
            where d.motorcycle_tour_id = m.id
          ),
          '[]'::json
        ) as departures
      from motorcycle_tours m
      where m.status = 'published'
      order by m.sort_order, m.title
      `,
  );
  return rows.map(toMotorcycleTour);
});

export const getMotorcycleTourBySlug = cache(
  async (slug: string): Promise<MotorcycleTour | undefined> => {
    const tours = await getMotorcycleTours();
    return tours.find((t) => t.slug === slug);
  },
);

export async function getFeaturedMotorcycleTours(
  limit = 3,
): Promise<MotorcycleTour[]> {
  const tours = await getMotorcycleTours();
  return tours.filter((t) => t.featured).slice(0, limit);
}

export async function getRelatedMotorcycleTours(
  slug: string,
  limit = 3,
): Promise<MotorcycleTour[]> {
  const tours = await getMotorcycleTours();
  const tour = tours.find((t) => t.slug === slug);
  if (!tour) return [];
  return tours
    .filter(
      (t) => t.slug !== slug && t.states.some((s) => tour.states.includes(s)),
    )
    .slice(0, limit);
}

/* --------------------------------------------------------------------- */
/* Events                                                                 */
/* --------------------------------------------------------------------- */

export const getEvents = cache(async (): Promise<NEEvent[]> => {
  const { rows } = await pool.query(
    `
    select
      e.slug, e.name, e.strapline, e.state, e.region, e.venue, e.locality,
      -- date columns come back as JS Date objects in the server's zone, which
      -- can land a day either side of the stored date. Every comparison in
      -- this app is string-on-string over ISO dates, so format in SQL.
      to_char(e.start_date, 'YYYY-MM-DD') as start_date,
      to_char(e.end_date, 'YYYY-MM-DD') as end_date,
      e.category, e.from_price, e.intro, e.body, e.lineup,
      e.hero_alt, e.image, e.featured,
      coalesce(
        (
          select json_agg(
            json_build_object(
              'name', t.name,
              'price', t.price,
              'description', t.description,
              'remaining', t.remaining,
              'perks', t.perks
            )
            order by t.sort_order
          )
          from event_ticket_tiers t
          where t.event_id = e.id
        ),
        '[]'::json
      ) as tickets
    from events e
    where e.status = 'published'
    order by e.start_date
    `,
  );
  return rows.map(toEvent);
});

export const getEventBySlug = cache(
  async (slug: string): Promise<NEEvent | undefined> => {
    const events = await getEvents();
    return events.find((e) => e.slug === slug);
  },
);

/**
 * Featured events first, topped up with the next ones coming, so a row of
 * four is always full. Past events are left out: a festival that has been
 * is not something to send anybody to.
 */
export async function getFeaturedEvents(limit = 3): Promise<NEEvent[]> {
  const today = new Date().toISOString().slice(0, 10);
  const coming = (await getEvents()).filter((e) => e.endDate >= today);
  return [
    ...coming.filter((e) => e.featured),
    ...coming.filter((e) => !e.featured),
  ].slice(0, limit);
}

export async function getEventsByState(state: StateSlug): Promise<NEEvent[]> {
  const events = await getEvents();
  return events.filter((e) => e.state === state);
}

/** Events falling inside a date window — used by the tour add-on step. */
export async function getEventsBetween(
  fromISO: string,
  toISO: string,
): Promise<NEEvent[]> {
  const events = await getEvents();
  return events.filter((e) => e.startDate <= toISO && e.endDate >= fromISO);
}

/* --------------------------------------------------------------------- */
/* Day activities                                                         */
/* --------------------------------------------------------------------- */

export const getActivities = cache(async (): Promise<Activity[]> => {
  const { rows } = await pool.query(
    `
    select
      a.slug, a.name, a.strapline, a.category, a.locality,
      a.duration_label, a.duration_hours, a.distance_km, a.best_time,
      a.from_price, a.group_size_max, a.meeting_point, a.intro, a.body,
      a.highlights, a.includes, a.excludes, a.hero_alt, a.image, a.featured
    from activities a
    where a.status = 'published'
    order by a.sort_order, a.name
    `,
  );
  return rows.map(toActivity);
});

export const getActivityBySlug = cache(
  async (slug: string): Promise<Activity | undefined> => {
    const activities = await getActivities();
    return activities.find((a) => a.slug === slug);
  },
);

export async function getFeaturedActivities(limit = 3): Promise<Activity[]> {
  const activities = await getActivities();
  return activities.filter((a) => a.featured).slice(0, limit);
}

export async function getActivitiesByCategory(
  category: Activity["category"],
): Promise<Activity[]> {
  const activities = await getActivities();
  return activities.filter((a) => a.category === category);
}

/** Related activities for a detail page: same category first, then the rest. */
export async function getRelatedActivities(
  slug: string,
  limit = 3,
): Promise<Activity[]> {
  const all = await getActivities();
  const activity = all.find((a) => a.slug === slug);
  if (!activity) return [];
  const others = all.filter((a) => a.slug !== slug);
  return [
    ...others.filter((a) => a.category === activity.category),
    ...others.filter((a) => a.category !== activity.category),
  ].slice(0, limit);
}

export async function getActivitiesByBand(bandId: string): Promise<Activity[]> {
  const index = ACTIVITY_BANDS.findIndex((b) => b.id === bandId);
  if (index < 0) return [];
  const floor = index === 0 ? 0 : ACTIVITY_BANDS[index - 1].max;
  const { max } = ACTIVITY_BANDS[index];
  const activities = await getActivities();
  return activities
    .filter((a) => a.durationHours > floor && a.durationHours <= max)
    .sort(
      (a, b) => a.durationHours - b.durationHours || a.fromPrice - b.fromPrice,
    );
}

/** The orienting numbers above the list: cheapest, shortest, furthest out. */
export async function getActivityRange() {
  const activities = await getActivities();
  return {
    count: activities.length,
    fromPrice: Math.min(...activities.map((a) => a.fromPrice)),
    shortestHours: Math.min(...activities.map((a) => a.durationHours)),
    furthestKm: Math.max(...activities.map((a) => a.distanceKm)),
    inCity: activities.filter((a) => a.distanceKm === 0).length,
  };
}

/* --------------------------------------------------------------------- */
/* Cafés                                                                  */
/* --------------------------------------------------------------------- */

export const getCafes = cache(async (): Promise<Cafe[]> => {
  const { rows } = await pool.query(
    `
    select c.slug, c.name, c.locality, c.blurb, c.images, c.hero_alt
    from cafes c
    where c.status = 'published'
    order by c.sort_order, c.name
    `,
  );
  return rows.map((row): Cafe => ({
    slug: row.slug as string,
    name: row.name as string,
    locality: row.locality as string,
    /* The column is `blurb`; the domain type calls it `note`. */
    note: row.blurb as string,
    images: (row.images ?? []) as string[],
    alt: row.hero_alt as string,
  }));
});

/**
 * The evenings on the home page.
 *
 * `fromPrice` is `undefined` where the column is null, which the card reads
 * as "not priced yet" and renders nothing for. That is the state the four
 * seeded rows are in: the figures in the old `config/dining.ts` were
 * invented, so they were not imported.
 */
export const getDiningExperiences = cache(
  async (): Promise<DiningExperience[]> => {
    const { rows } = await pool.query(
      `
      select d.slug, d.kind, d.name, d.blurb, d.location,
             d.from_price, d.image, d.hero_alt
      from dining_experiences d
      where d.status = 'published'
      order by d.sort_order, d.name
      `,
    );
    return rows.map((row): DiningExperience => ({
      slug: row.slug as string,
      kind: row.kind as string,
      name: row.name as string,
      copy: row.blurb as string,
      where: row.location as string,
      fromPrice: row.from_price === null ? undefined : Number(row.from_price),
      image: (row.image as string | null) ?? undefined,
      alt: row.hero_alt as string,
    }));
  },
);

/**
 * Published campsites.
 *
 * These seed as drafts, so an empty list is the expected state until the
 * office has checked each one. Both pages are written for that.
 */
export const getCampsites = cache(async (): Promise<Campsite[]> => {
  const { rows } = await pool.query(
    `
    select c.slug, c.name, c.strapline, c.state::text as state, c.locality,
           c.nearest_town, c.ground, c.altitude, c.access, c.intro,
           c.facilities, c.bring, c.best_months, c.max_tents, c.from_price,
           c.image, c.images, c.hero_alt
    from campsites c
    where c.status = 'published'
    order by c.sort_order, c.name
    `,
  );
  return rows.map(toCampsite);
});

export const getCampsiteBySlug = cache(
  async (slug: string): Promise<Campsite | undefined> => {
    const sites = await getCampsites();
    return sites.find((c) => c.slug === slug);
  },
);

export const getCampsitesByState = cache(
  async (state: StateSlug): Promise<Campsite[]> => {
    const sites = await getCampsites();
    return sites.filter((c) => c.state === state);
  },
);

function toCampsite(row: Record<string, unknown>): Campsite {
  return {
    slug: row.slug as string,
    name: row.name as string,
    strapline: row.strapline as string,
    state: row.state as StateSlug,
    locality: row.locality as string,
    nearestTown: row.nearest_town as string,
    ground: row.ground as string,
    altitude: row.altitude === null ? null : Number(row.altitude),
    access: row.access as string,
    intro: row.intro as string,
    facilities: (row.facilities ?? []) as string[],
    bring: (row.bring ?? []) as string[],
    bestMonths: (row.best_months ?? []) as string[],
    maxTents: row.max_tents === null ? null : Number(row.max_tents),
    fromPrice: row.from_price === null ? null : Number(row.from_price),
    image: (row.image as string | null) ?? null,
    images: (row.images ?? []) as string[],
    heroAlt: row.hero_alt as string,
  };
}

export const getCafeBySlug = cache(
  async (slug: string): Promise<Cafe | undefined> => {
    const cafes = await getCafes();
    return cafes.find((c) => c.slug === slug);
  },
);

/* --------------------------------------------------------------------- */
/* Destinations                                                           */
/* --------------------------------------------------------------------- */

/*
 * `getDestinationName` is deliberately NOT here.
 *
 * It maps a state slug to its display label, is called from twenty-odd
 * components — several of them deep inside render helpers that build strings
 * — and the answer is "Assam" for "assam" in every conceivable future of this
 * business. Making those call sites async to look up a word nobody will edit
 * buys nothing and risks a lot, so it stays a synchronous export of
 * `@/content/destinations`. Everything editable about a destination — the
 * tagline, the intro, the body, the months — comes from the rows below.
 */

export const getDestinations = cache(async (): Promise<Destination[]> => {
  const { rows } = await pool.query(
    `
    select
      -- slug is the state_slug enum itself, not an array, but node-postgres
      -- hands back an unknown scalar OID as a string either way.
      d.slug::text as slug,
      d.name, d.tagline, d.intro, d.body, d.region, d.tint,
      d.requires_ilp, d.requires_pap, d.best_months, d.gateway,
      d.known_for, d.hero_alt, d.image
    from destinations d
    where d.status = 'published'
    order by d.sort_order, d.name
    `,
  );
  return rows.map((row): Destination => ({
    slug: row.slug as StateSlug,
    name: row.name as string,
    tagline: row.tagline as string,
    intro: row.intro as string,
    body: (row.body ?? []) as string[],
    region: row.region as Destination["region"],
    tint: row.tint as Destination["tint"],
    requiresILP: Boolean(row.requires_ilp),
    requiresPAP: Boolean(row.requires_pap),
    bestMonths: (row.best_months ?? []) as string[],
    gateway: row.gateway as string,
    knownFor: (row.known_for ?? []) as string[],
    heroAlt: row.hero_alt as string,
    image: opt<string>(row.image),
  }));
});

export const getDestinationBySlug = cache(
  async (slug: string): Promise<Destination | undefined> => {
    const destinations = await getDestinations();
    return destinations.find((d) => d.slug === slug);
  },
);

/** States that need an Inner Line Permit for Indian nationals. */
export async function getILPStates(): Promise<Destination[]> {
  const destinations = await getDestinations();
  return destinations.filter((d) => d.requiresILP);
}

/* --------------------------------------------------------------------- */
/* Journal                                                                */
/* --------------------------------------------------------------------- */

export const getJournalPosts = cache(async (): Promise<JournalPost[]> => {
  const { rows } = await pool.query(
    `
    select
      j.slug, j.title, j.excerpt, j.body,
      to_char(j.published_at, 'YYYY-MM-DD') as published_at,
      j.reading_minutes, j.author, j.region, j.tag, j.hero_alt, j.image
    from journal_posts j
    where j.status = 'published'
    order by j.published_at desc
    `,
  );
  return rows.map((row): JournalPost => ({
    slug: row.slug as string,
    title: row.title as string,
    excerpt: row.excerpt as string,
    body: (row.body ?? []) as string[],
    publishedAt: row.published_at as string,
    readingMinutes: num(row.reading_minutes),
    author: row.author as string,
    region: row.region as JournalPost["region"],
    tag: row.tag as string,
    heroAlt: row.hero_alt as string,
    image: opt<string>(row.image),
  }));
});

export const getJournalPostBySlug = cache(
  async (slug: string): Promise<JournalPost | undefined> => {
    const posts = await getJournalPosts();
    return posts.find((p) => p.slug === slug);
  },
);

/* --------------------------------------------------------------------- */
/* Row mappers for the larger shapes                                      */
/* --------------------------------------------------------------------- */

function toMotorcycleTour(row: Row): MotorcycleTour {
  return {
    slug: row.slug as string,
    title: row.title as string,
    strapline: row.strapline as string,
    states: (row.states ?? []) as MotorcycleTour["states"],
    region: row.region as MotorcycleTour["region"],
    nights: num(row.nights),
    days: num(row.days),
    distanceKm: num(row.distance_km),
    maxAltitude: num(row.max_altitude),
    fromPrice: num(row.from_price),
    pillionPrice: num(row.pillion_price),
    intro: row.intro as string,
    terrain: (row.terrain ?? []) as string[],
    bikes: (row.bikes ?? []) as MotorcycleTour["bikes"],
    supportVehicle: (row.support_vehicle ?? []) as string[],
    highlights: (row.highlights ?? []) as string[],
    includes: (row.includes ?? []) as string[],
    excludes: (row.excludes ?? []) as string[],
    itinerary: (row.itinerary ?? []) as MotorcycleTour["itinerary"],
    departures: ((row.departures ?? []) as Departure[]).map((d) => ({
      ...d,
      wasPerPerson: opt<number>(d.wasPerPerson),
    })),
    difficulty: row.difficulty as MotorcycleTour["difficulty"],
    groupSizeMax: num(row.group_size_max),
    startsAt: row.starts_at as string,
    endsAt: row.ends_at as string,
    requiresILP: Boolean(row.requires_ilp),
    ridingExperience: row.riding_experience as string,
    heroAlt: row.hero_alt as string,
    image: opt<string>(row.image),
    featured: Boolean(row.featured),
  };
}

function toEvent(row: Row): NEEvent {
  const lineup = (row.lineup ?? []) as string[];
  return {
    slug: row.slug as string,
    name: row.name as string,
    strapline: row.strapline as string,
    state: row.state as StateSlug,
    region: row.region as NEEvent["region"],
    venue: row.venue as string,
    locality: row.locality as string,
    startDate: row.start_date as string,
    endDate: row.end_date as string,
    category: row.category as NEEvent["category"],
    fromPrice: num(row.from_price),
    intro: row.intro as string,
    body: (row.body ?? []) as string[],
    /*
     * `lineup` is optional on the type and NOT NULL with an empty default in
     * the column, so "no lineup" arrives as `[]` and has to be turned back
     * into absent — otherwise a `lineup && lineup.length` check in a template
     * reads an empty heading as present.
     */
    lineup: lineup.length ? lineup : undefined,
    tickets: ((row.tickets ?? []) as NEEvent["tickets"]).map((t) => ({
      ...t,
      /* `remaining: null` means unlimited and is part of the type. */
      remaining: t.remaining ?? null,
    })),
    heroAlt: row.hero_alt as string,
    image: opt<string>(row.image),
    featured: Boolean(row.featured),
  };
}

function toActivity(row: Row): Activity {
  return {
    slug: row.slug as string,
    name: row.name as string,
    strapline: row.strapline as string,
    category: row.category as Activity["category"],
    locality: row.locality as string,
    durationLabel: row.duration_label as string,
    /* `double precision` arrives as a number; `numeric` would not. */
    durationHours: num(row.duration_hours),
    distanceKm: num(row.distance_km),
    bestTime: row.best_time as string,
    fromPrice: num(row.from_price),
    groupSizeMax: num(row.group_size_max),
    meetingPoint: row.meeting_point as string,
    intro: row.intro as string,
    body: (row.body ?? []) as string[],
    highlights: (row.highlights ?? []) as string[],
    includes: (row.includes ?? []) as string[],
    excludes: (row.excludes ?? []) as string[],
    heroAlt: row.hero_alt as string,
    image: opt<string>(row.image),
    featured: Boolean(row.featured),
  };
}

/* --------------------------------------------------------------------- */
/* Site copy: questions, policies and the standard terms                  */
/* --------------------------------------------------------------------- */

export const getFaqs = cache(async (): Promise<FaqItem[]> => {
  const { rows } = await pool.query(
    `
    select f.question, f.answer, f.topic::text as topic
    from faqs f
    where f.status = 'published'
    -- sort_order carries the order the content file had them in, which is
    -- grouped by topic. The page relies on that grouping, so it is the
    -- ordering and not an afterthought.
    order by f.sort_order
    `,
  );
  return rows.map((row) => ({
    question: row.question as string,
    answer: row.answer as string,
    topic: row.topic as FaqItem["topic"],
  }));
});

/** The topics in the order they first appear, which is the order shown. */
export async function getFaqTopics(): Promise<FaqItem["topic"][]> {
  const faqs = await getFaqs();
  return Array.from(new Set(faqs.map((f) => f.topic)));
}

export const getPolicies = cache(async (): Promise<Policy[]> => {
  const { rows } = await pool.query(
    `
    select
      p.slug, p.title, p.sections,
      -- The domain's updatedAt is the date the policy itself last changed,
      -- which is a fact about the document and not about the row. The row's
      -- own updated_at is trigger-managed and moves when anybody touches it,
      -- so publishing an unrelated edit would silently redate every policy.
      to_char(p.effective_from, 'YYYY-MM-DD') as effective_from
    from policies p
    where p.status = 'published'
    order by p.slug
    `,
  );
  return rows.map((row) => ({
    slug: row.slug as string,
    title: row.title as string,
    updatedAt: row.effective_from as string,
    sections: (row.sections ?? []) as Policy["sections"],
  }));
});

export const getPolicyBySlug = cache(
  async (slug: string): Promise<Policy | undefined> => {
    const policies = await getPolicies();
    return policies.find((p) => p.slug === slug);
  },
);

/**
 * What a trip's price covers, and what it does not.
 *
 * Two well-known keys rather than two columns on a singleton row, so the
 * office edits them as two lists. These are the client's commercial terms:
 * changing a line changes what the business has told somebody it will
 * provide.
 *
 * The forty-seven catalogue tours do not read this. They each carry their own
 * `includes` and `excludes`, which already had these lines spread into them
 * when the content was imported -- a tour can append its own extras, so its
 * list is its own. This is the planner's copy of the same terms.
 */
export const getQuoteTerms = cache(
  async (): Promise<{ includes: string[]; excludes: string[] }> => {
    const { rows } = await pool.query(
      `select q.key, q.items from quote_terms q`,
    );
    const byKey = new Map(
      rows.map((r) => [r.key as string, r.items as string[]]),
    );
    return {
      includes: byKey.get("includes") ?? [],
      excludes: byKey.get("excludes") ?? [],
    };
  },
);

/* --------------------------------------------------------------------- */
/* Site-wide copy                                                         */
/* --------------------------------------------------------------------- */

export type SiteCopy = {
  contact: { email: string; phone: string; whatsapp: string; address: string };
  social: { label: string; href: string }[];
  tagline: string;
  description: string;
};

/**
 * The copy the business sets, with the code's values as the defaults.
 *
 * Two rules, both from the note on the `site_content` table:
 *
 *  - **The code says what exists, the database says what it says.** The shape
 *    below is the contract. A key the table does not have falls back to
 *    `src/config/site.ts`, and a key the table has that is not read here is
 *    inert. That is what makes a typo in the admin unable to blank the
 *    footer.
 *
 *  - **Constants are not copy.** `site.name`, `url`, `locale`, `currency` and
 *    the logo's dimensions stay in the config file, because the build and the
 *    canonical URLs depend on them and a half-saved row should not be able to
 *    break a layout or an SEO tag.
 */
export const getSiteCopy = cache(async (): Promise<SiteCopy> => {
  const { rows } = await pool.query(
    `select s.key, s.value from site_content s`,
  );
  const byKey = new Map(rows.map((r) => [r.key as string, r.value]));

  /* Falls back per key, not wholesale: one missing row must not drop five. */
  const str = (key: string, fallback: string): string => {
    const value = byKey.get(key);
    return typeof value === "string" && value.length > 0 ? value : fallback;
  };

  const social = byKey.get("social");
  return {
    contact: {
      email: str("contact.email", site.contact.email),
      phone: str("contact.phone", site.contact.phone),
      whatsapp: str("contact.whatsapp", site.contact.whatsapp),
      address: str("contact.address", site.contact.address),
    },
    social: Array.isArray(social)
      ? (social as SiteCopy["social"])
      : (site.social as unknown as SiteCopy["social"]),
    tagline: str("tagline", site.tagline),
    description: str("description", site.description),
  };
});
