/**
 * Freeze `src/content/*` into one JSON document for the API to import.
 *
 * ## Why a dump and not a direct insert
 *
 * The content modules resolve `@/*`, which only works with this project's
 * tsconfig as the entry point. The API is a separate package with its own
 * tsconfig and its own `pg`. Rather than teach either one about the other's
 * module resolution — or add `pg` to the Next.js app, which then ships to
 * Vercel for no reason — this step runs here, where the imports work, and
 * writes a file the API can read with nothing but `JSON.parse`.
 *
 * The file is also what you look at when a price arrives in the database
 * wrong — a direct insert leaves nothing to inspect. It is **not** committed,
 * though: it is generated from `src/content/*.ts`, which is in version
 * control, so committing it would hold the same content twice and let the
 * copy drift from its source. Regenerate it rather than reading an old one.
 *
 * Run with the API's tsx, from the repository root:
 *   ./api/node_modules/.bin/tsx scripts/dump-content.ts
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

import { getDestinations } from "@/content/destinations";
import { getTours } from "@/content/tours";
import { getMotorcycleTours } from "@/content/motorcycle-tours";
import { getHomestays, GUWAHATI_SLUGS } from "@/content/homestays";
import { getEvents } from "@/content/events";
import { getActivities } from "@/content/activities";
import { getCafes } from "@/content/cafes";
import { getCampsites } from "@/content/campsites";
import { diningExperiences } from "@/config/dining";
import { getJournalPosts } from "@/content/journal";
import { getFaqs, getPolicies } from "@/content/site-content";
import {
  PLACE_OPTIONS,
  GENERIC,
  GATEWAY_POINTS,
  STAY_AMENITIES,
  FLEET,
} from "@/content/day-options";
import { days as dayTemplates } from "@/content/day-library";
import { getRoute } from "@/content/routes";
import { localGuideFor } from "@/content/local-guide";
import { STANDARD_INCLUDES, STANDARD_EXCLUDES } from "@/content/inclusions";
import { site } from "@/config/site";

const STATES = [
  "assam",
  "meghalaya",
  "arunachal-pradesh",
  "nagaland",
  "manipur",
  "mizoram",
  "tripura",
  "sikkim",
] as const;

const payload = {
  /*
   * Stamped so a database can be traced back to the commit its content came
   * from. The importer prints it.
   */
  dumpedAt: new Date().toISOString(),

  destinations: getDestinations(),
  tours: getTours(),
  motorcycleTours: getMotorcycleTours(),
  /*
   * `bookable` is carried into the dump rather than inferred later: the
   * membership test lives here, in the module that owns the list, and the
   * importer should not have to know what a "Guwahati house" is.
   */
  homestays: getHomestays().map((h) => ({
    ...h,
    bookable: GUWAHATI_SLUGS.has(h.slug),
  })),
  events: getEvents(),
  activities: getActivities(),
  cafes: getCafes(),
  campsites: getCampsites(),
  dining: diningExperiences,
  journalPosts: getJournalPosts(),
  faqs: getFaqs(),
  policies: getPolicies(),

  /*
   * `demoBookings` and `demoPermits` used to be dumped here, from a
   * `src/content/account.ts` of fictional records. They are gone: the account
   * screens read the signed-in traveller's own bookings from the API, and the
   * importer never read these anyway — it dumped them and dropped them.
   *
   * Seeding sample bookings would also have been actively harmful now that
   * bookings consume seats and carry money: a fabricated one would show up in
   * the office's figures as real revenue.
   */

  /* --- The planner ---------------------------------------------------- */
  /*
   * The named places, plus the generic fallback under the reserved key "*".
   * `optionsForPlace` looks a place up and falls back to that row, so the
   * fallback has to be in the table for an unlisted place to show anything.
   */
  placeOptions: { ...PLACE_OPTIONS, "*": GENERIC },
  gatewayPoints: GATEWAY_POINTS,
  dayTemplates,
  stayAmenities: STAY_AMENITIES,
  /* The vehicles a party can be driven in. A table now, not an array. */
  vehicles: FLEET,

  /*
   * `getRoute` and `localGuideFor` are per-state accessors, so they are
   * walked rather than exported wholesale. `localGuideFor` returns null where
   * nothing is written, which is preserved — the panel renders nothing for
   * those states and an empty object would be a different claim.
   */
  /*
   * The whole route, not just its legs. `arrive`, `depart` and `minDays` were
   * dropped here, which left the stored routes unbuildable -- an itinerary is
   * arrival, then legs, then departure. `maxDays` is not emitted: it is
   * legs + 2 and is computed where it is read.
   */
  routes: Object.fromEntries(STATES.map((s) => [s, getRoute(s)])),
  localGuides: Object.fromEntries(STATES.map((s) => [s, localGuideFor(s)])),

  quoteTerms: {
    includes: STANDARD_INCLUDES,
    excludes: STANDARD_EXCLUDES,
  },

  /*
   * Site-wide copy the business sets, as opposed to site-wide constants the
   * build needs.
   *
   * The split is deliberate. `site.name`, `url`, `locale`, `currency` and the
   * logo's dimensions are facts the code and the build depend on, and a
   * half-saved row in the admin should never be able to break a canonical URL
   * or a layout. What is here instead is the copy: how to reach the office,
   * where to follow it, and the one-line and one-paragraph descriptions that
   * go into page metadata.
   *
   * Every one of these ships as a placeholder -- "hello@holidaysonwheels
   * .example", "+91 98640 00000" -- so they are also the rows that have to be
   * right before launch, and the reason this table existing but being empty
   * was worse than not existing.
   */
  siteContent: {
    "contact.email": {
      value: site.contact.email,
      label: "Email address",
      description: "Shown in the footer, the menu and on the contact page.",
      group: "contact",
      sortOrder: 0,
    },
    "contact.phone": {
      value: site.contact.phone,
      label: "Phone number",
      description:
        "Shown as written and dialled with the spaces stripped, so it can be formatted for reading.",
      group: "contact",
      sortOrder: 1,
    },
    "contact.address": {
      value: site.contact.address,
      label: "Address",
      description: "One line. Footer, contact page and the closing card.",
      group: "contact",
      sortOrder: 2,
    },
    social: {
      value: site.social,
      label: "Social links",
      description:
        "A list of label and href pairs. Shown in the footer and on the contact page.",
      group: "contact",
      sortOrder: 3,
    },
    tagline: {
      value: site.tagline,
      label: "Tagline",
      description:
        "One line, under the wordmark in the footer and in the page title.",
      group: "general",
      sortOrder: 0,
    },
    description: {
      value: site.description,
      label: "Site description",
      description:
        "One paragraph. The meta description every page inherits, and what a search result shows.",
      group: "general",
      sortOrder: 1,
    },
  },
};

const out = resolve(process.cwd(), "api/seed/content.json");
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(payload, null, 2) + "\n", "utf8");

const counts = Object.entries(payload)
  .filter(([, v]) => v && typeof v === "object")
  .map(
    ([k, v]) =>
      `  ${k}: ${Array.isArray(v) ? v.length : Object.keys(v).length}`,
  )
  .join("\n");

console.log(`wrote ${out}\n${counts}`);
