import type { FieldDescriptor } from "@/lib/admin-fields";

/**
 * Plain English for the office forms.
 *
 * ## The problem this solves
 *
 * The create and edit forms are generated from the field descriptors the API
 * sends, which are derived from the database columns. That is what makes them
 * correct and what keeps them in step with the schema automatically — a
 * column added to `tours` appears in the form without anybody editing the
 * admin. It is also why they read like a database: a new tour was
 * twenty-seven labelled boxes in column order, beginning with `slug`, with
 * `priceBands` and `itinerary` as raw JSON somewhere in the middle and no
 * indication which of the twenty-seven actually had to be filled in.
 *
 * Somebody who knows the schema can fill that in. The person who runs the
 * office cannot, and should not have to.
 *
 * So this file is the presentation layer the descriptors deliberately do not
 * carry: a human label, a line of help, an example, and — most of it — an
 * *order*, so that the fields arrive in the sequence somebody describing a
 * trip would actually think of them. What it is, where it goes, how long,
 * what it costs, who it suits, what is included, the photographs, and only
 * then the publishing switches.
 *
 * ## Why it is keyed by field name and not by resource
 *
 * `fromPrice` means the same thing on a tour, an expedition, a homestay, an
 * event and an activity, and `slug` means the same thing on all of them. One
 * entry per concept rather than five means the wording cannot drift between
 * two forms that show the same box, which is how an operator ends up
 * believing two fields differ when they do not. The handful of fields that
 * genuinely do differ by resource take their wording from `BY_RESOURCE`.
 *
 * ## Why an unknown field still renders
 *
 * Anything this file has not heard of falls into the last group with the
 * API's own label. A column added to the database must keep appearing in the
 * form whether or not anybody remembered to describe it here — silently
 * dropping it would be a field the office cannot edit and cannot see is
 * missing. The groups are a reordering, never a filter.
 */

export type FieldGuide = {
  /** Replaces the API's label. Sentence case, no jargon. */
  label?: string;
  /** One line under the control. Say what to type, not what the column is. */
  help?: string;
  /** Shown in the empty box. Must be a plausible real value. */
  placeholder?: string;
  /** Half-width on a wide screen, for fields that are a word or a number. */
  half?: boolean;
  /** Prefixed inside the control. `₹` for money. */
  prefix?: string;
};

type Group = {
  id: string;
  /** The heading. A question where one reads better than a noun. */
  title: string;
  /** One line under the heading, explaining what the section is for. */
  blurb?: string;
  /** Field names, in the order they should appear. */
  keys: string[];
};

/*
 * The sections, in order. A field listed in more than one group would be
 * rendered twice and submitted twice, so `groupFields` below asserts the keys
 * are unique rather than trusting this list to stay that way.
 */
const GROUPS: Group[] = [
  {
    id: "basics",
    title: "What is it?",
    blurb:
      "The name and the short description that appear at the top of the page.",
    keys: ["name", "title", "strapline", "intro", "slug"],
  },
  {
    id: "machine",
    title: "The machine",
    blurb: "What a rider wants to know before they pick this one.",
    keys: [
      "engineCc",
      "transmission",
      "fuel",
      "mileageKmpl",
      "seats",
      "helmetsIncluded",
      "specs",
    ],
  },
  {
    id: "where",
    title: "Where is it?",
    blurb: "Used for the map, the filters, and the breadcrumbs.",
    keys: [
      "states",
      "state",
      "region",
      "locality",
      "venue",
      "meetingPoint",
      "lat",
      "lng",
    ],
  },
  {
    id: "when",
    title: "How long, and when?",
    keys: [
      "nights",
      "days",
      "durationLabel",
      "durationHours",
      "startDate",
      "endDate",
      "startsAt",
      "endsAt",
      "distanceKm",
      "maxAltitude",
      "bestTime",
    ],
  },
  {
    id: "price",
    title: "What does it cost?",
    blurb:
      "Everything here is in rupees. Type it however you like — 85000 or 85,000.",
    keys: [
      "fromPrice",
      "pillionPrice",
      "singleSupplement",
      "priceBands",
      "pricePerDay",
      "pricePerHour",
      "pricePerWeek",
      "pricePerMonth",
      "deposit",
      "kmPerDayIncluded",
      "excessKmCharge",
    ],
  },
  {
    id: "suits",
    title: "Who is it for?",
    keys: [
      "category",
      "types",
      "difficulty",
      "minimumAge",
      "experienceNote",
      "ridingExperience",
      "groupSizeMax",
      "maxGuests",
      "bedrooms",
      "suitability",
      "requiresIlp",
    ],
  },
  {
    id: "detail",
    title: "What happens, and what is included?",
    blurb:
      "Lists go one item per line. Leave anything you do not need empty — empty sections are hidden on the site.",
    keys: [
      "highlights",
      "body",
      "includes",
      "excludes",
      "amenities",
      "houseRules",
      "mealsIncluded",
      "terrain",
      "supportVehicle",
      "bikes",
      "lineup",
      "itinerary",
      "features",
    ],
  },
  {
    id: "host",
    title: "The host",
    blurb:
      "Shown on the homestay's page, in the host's own words where you have them.",
    keys: ["hostName", "hostStory"],
  },
  {
    id: "photos",
    title: "Photographs",
    keys: ["image", "heroAlt", "gallery"],
  },
  {
    id: "publishing",
    title: "Publishing",
    blurb: "Whether this is on the site yet, and where it sits in the list.",
    keys: [
      "status",
      "featured",
      "bookable",
      "sortOrder",
      "rating",
      "reviewCount",
      "unitsTotal",
    ],
  },
];

/** The group anything unrecognised falls into. */
const OTHER: Group = {
  id: "other",
  title: "Anything else",
  blurb:
    "Fields the site added recently. Ask if you are unsure what one is for.",
  keys: [],
};

const FIELDS: Record<string, FieldGuide> = {
  /* — What is it — */
  title: {
    label: "Name",
    help: "What it is called on the site. This is the page's heading.",
    placeholder: "Kaziranga and the Brahmaputra",
  },
  name: {
    label: "Name",
    help: "What it is called on the site. This is the page's heading.",
  },
  strapline: {
    label: "One-line summary",
    help: "A single sentence under the name. Say what makes this one different, not what it is.",
    placeholder: "Four mornings on the river, two in the grassland.",
  },
  intro: {
    label: "Opening paragraph",
    help: "Two or three sentences for the top of the page. Write it as you would say it to somebody asking.",
  },
  slug: {
    label: "Web address",
    help: "The last part of the link. Lowercase, words joined by dashes, no spaces. Changing it on something already published breaks the old link.",
    placeholder: "kaziranga-brahmaputra",
  },

  /* — Where — */
  states: {
    label: "States it passes through",
    help: "Tick every one. This is what the state filters on the site search by.",
  },
  state: { label: "State" },
  region: {
    label: "Area",
    help: "The part of the state, in the words a visitor would use.",
    placeholder: "Upper Assam",
    half: true,
  },
  locality: {
    label: "Town or village",
    help: "The nearest place somebody could point to on a map.",
    half: true,
  },
  venue: { label: "Venue", help: "Where it is actually held.", half: true },
  meetingPoint: {
    label: "Where to meet",
    help: "Exactly where guests should turn up, as you would tell them on the phone.",
  },
  lat: {
    label: "Latitude",
    help: "From the map pin. Right-click the spot in Google Maps and the two numbers are at the top.",
    placeholder: "26.5775",
    half: true,
  },
  lng: { label: "Longitude", placeholder: "93.1711", half: true },

  /* — When — */
  nights: { label: "Nights", half: true },
  days: {
    label: "Days",
    help: "Counting the day they arrive and the day they leave.",
    half: true,
  },
  durationLabel: {
    label: "How long it takes",
    help: "In words, as it appears on the page.",
    placeholder: "Half a day",
    half: true,
  },
  durationHours: {
    label: "Hours",
    help: "The same thing as a number, for sorting and filtering.",
    half: true,
  },
  startDate: {
    label: "First day",
    help: "Year-month-day, like 2027-02-14.",
    placeholder: "2027-02-14",
    half: true,
  },
  endDate: { label: "Last day", placeholder: "2027-02-16", half: true },
  startsAt: {
    label: "Starts from",
    help: "The town the trip begins in, where guests are picked up.",
    placeholder: "Jorhat",
    half: true,
  },
  endsAt: {
    label: "Ends at",
    help: "Where it finishes, if that is somewhere else.",
    placeholder: "Guwahati",
    half: true,
  },
  distanceKm: {
    label: "Distance covered",
    help: "In kilometres, across the whole trip.",
    half: true,
  },
  maxAltitude: {
    label: "Highest point",
    help: "In metres above sea level. Anything over about 3,500 is worth warning guests about.",
    half: true,
  },
  bestTime: {
    label: "Best time of year",
    help: "Which months, and why those months.",
  },

  /* — Price — */
  fromPrice: {
    label: "Price from",
    help: "The lowest price one person pays. The site shows this as “from ₹…”.",
    prefix: "₹",
    half: true,
  },
  pillionPrice: {
    label: "Price for a pillion",
    help: "What a second person on the same bike pays.",
    prefix: "₹",
    half: true,
  },
  singleSupplement: {
    label: "Single-room supplement",
    help: "The extra somebody travelling alone pays for a room to themselves. Leave empty if there is none.",
    prefix: "₹",
    half: true,
  },
  priceBands: {
    label: "Price by group size",
    help: "Cheaper per person as the group grows. `fromPax` is the smallest group that gets that price.",
  },

  /* — Who — */
  category: { label: "Kind", half: true },
  types: {
    label: "What kind of trip it is",
    help: "Tick every one that fits. These are the filters on the tours page.",
  },
  difficulty: {
    label: "How demanding is it?",
    help: "Be honest here — it is the most common reason a guest is unhappy on arrival.",
    half: true,
  },
  ridingExperience: {
    label: "Riding experience needed",
    help: "What a rider should already be comfortable with before booking.",
  },
  groupSizeMax: {
    label: "Most guests on one departure",
    help: "The point at which a departure is full.",
    half: true,
  },
  maxGuests: { label: "Sleeps", help: "Most guests at once.", half: true },
  bedrooms: { label: "Bedrooms", half: true },
  suitability: {
    label: "Suitable for",
    help: "Tick every one. Leaving a box unticked is not a promise it is unsuitable, only that it is not advertised.",
  },
  requiresIlp: {
    label: "Guests need an Inner Line Permit",
    help: "Tick for Arunachal Pradesh, Nagaland and Mizoram. The site then shows the permit guidance on the booking form.",
  },

  /* — Detail — */
  highlights: {
    label: "Highlights",
    help: "Three to six, one per line. The things somebody would tell a friend about afterwards.",
  },
  body: {
    label: "The full description",
    help: "One paragraph per line. These run down the page under the opening.",
  },
  includes: {
    label: "What the price includes",
    help: "One per line. Be specific — “all breakfasts” rather than “meals”.",
  },
  excludes: {
    label: "What it does not include",
    help: "One per line. Everything here is a refund conversation you will not have to have.",
  },
  amenities: { label: "Amenities", help: "One per line." },
  houseRules: {
    label: "House rules",
    help: "One per line, in the host's words where you have them.",
  },
  mealsIncluded: { label: "Meals included", half: true },
  terrain: {
    label: "Terrain",
    help: "One per line — what the surface is actually like.",
  },
  supportVehicle: {
    label: "What the support vehicle carries",
    help: "One per line.",
  },
  bikes: {
    label: "Bikes available",
    help: "One entry per bike, with what it costs to hire.",
  },
  lineup: { label: "Who is appearing", help: "One per line." },
  itinerary: {
    label: "Day by day",
    help: "One entry per day, in order. Each needs a day number, a title and a description.",
  },

  /* — Host — */
  hostName: { label: "Host's name", half: true },
  hostStory: {
    label: "About the host",
    help: "A few sentences. This is often what decides a booking.",
  },

  /* — Photographs — */
  image: {
    label: "Main photograph",
    help: "The one at the top of the page. Upload it, or pick one already in the library.",
  },
  heroAlt: {
    label: "Describe the photograph",
    help: "For somebody using a screen reader, and shown if the image fails to load. Say what is in it — “a rhino in morning mist at Kaziranga”, not “Kaziranga photo”.",
  },
  gallery: {
    label: "More photographs",
    help: "One path per line. Use the main photograph box above to upload, then copy the path here.",
  },

  /* — Publishing — */
  status: {
    label: "Is it live?",
    help: "Draft is only visible to the office. Nothing is published until this says so.",
    half: true,
  },
  featured: {
    label: "Show on the homepage",
    help: "Only a few things should be featured at once, or none of them stand out.",
  },
  bookable: {
    label: "Guests can book this online",
    help: "Untick to show the page with an enquiry form instead of a booking one.",
  },
  sortOrder: {
    label: "Position in the list",
    help: "Lower numbers come first. Leave at 0 unless you want to pin something to the top.",
    half: true,
  },
  rating: {
    label: "Rating out of five",
    help: "Only fill in if it reflects real reviews.",
    half: true,
  },
  reviewCount: { label: "Number of reviews", half: true },

  /* — BeepDrive: the machine — */
  engineCc: {
    label: "Engine size",
    help: "In cc. A scooter is around 110, a Classic 350 is 349, a Himalayan 450.",
    placeholder: "349",
    half: true,
  },
  transmission: {
    label: "Gears or twist-and-go",
    help: "Automatic means a scooter — no clutch, no gear lever.",
    half: true,
  },
  fuel: { label: "Petrol or electric", half: true },
  mileageKmpl: {
    label: "Mileage",
    help: "Kilometres per litre, as the manufacturer states it. Leave empty for an electric.",
    placeholder: "35",
    half: true,
  },
  seats: {
    label: "Riders",
    help: "Including the pillion. Two for almost everything.",
    half: true,
  },
  specs: {
    label: "More specs",
    help: 'Anything else a rider asks about, one per line as "Label: value" — Top speed: 110 km/h, Fuel tank: 13 litres, Weight: 195 kg, Seat height: 805 mm. Shown on the bike\'s page in this order; leave empty for none.',
    placeholder: "Top speed: 110 km/h\nFuel tank: 13 litres",
  },
  helmetsIncluded: {
    label: "Helmets supplied",
    help: "How many go out with the bike. Two for a motorcycle, often one with a scooter.",
    half: true,
  },

  /* — BeepDrive: money — */
  pricePerDay: {
    label: "Price per day",
    help: "The headline rate, and the one the fleet page sorts by.",
    prefix: "₹",
    half: true,
  },
  pricePerHour: {
    label: "Price per hour",
    help: "For a half-day hire. Leave empty if this one goes out by the day only.",
    prefix: "₹",
    half: true,
  },
  pricePerWeek: {
    label: "Price per week",
    help: "Leave empty for no weekly discount. A week priced above seven days is ignored rather than charged.",
    prefix: "₹",
    half: true,
  },
  pricePerMonth: {
    label: "Price per month",
    help: "Thirty days. Leave empty for no monthly rate.",
    prefix: "₹",
    half: true,
  },
  deposit: {
    label: "Refundable deposit",
    help: "Held against damage and traffic fines, and returned when the bike comes back.",
    prefix: "₹",
    half: true,
  },
  kmPerDayIncluded: {
    label: "Kilometres included a day",
    help: "Leave this and the next box empty for unlimited. Fill in both, or neither.",
    placeholder: "150",
    half: true,
  },
  excessKmCharge: {
    label: "Charge per extra kilometre",
    help: "What a rider pays over the daily allowance.",
    prefix: "₹",
    half: true,
  },

  /* — BeepDrive: riding it — */
  minimumAge: {
    label: "Minimum age",
    help: "The youngest the insurer accepts for this class of machine.",
    half: true,
  },
  experienceNote: {
    label: "Experience needed",
    help: "Say so plainly if this is not a first bike. Shown as a warning on its page.",
  },
  features: {
    label: "What it has",
    help: "One per line — disc brakes, ABS, a phone mount, panniers.",
  },
  unitsTotal: {
    label: "How many you have",
    help: "Used to work out how many are free for a rider's dates. Two bookings can never be taken against one machine.",
    half: true,
  },
};

/**
 * The few fields whose wording genuinely differs by resource.
 *
 * Kept small on purpose. If an entry here only rephrases the shared one, it
 * is two sentences to keep in step for no gain, and the shared one should be
 * improved instead.
 */
const BY_RESOURCE: Record<string, Record<string, FieldGuide>> = {
  homestays: {
    strapline: {
      label: "One-line summary",
      help: "A single sentence under the name. What the house is like to stay in, not where it is.",
      placeholder: "A tea-planter's bungalow with six acres of garden.",
    },
  },
  "motorcycle-tours": {
    title: {
      label: "Name",
      help: "What the expedition is called on the site.",
      placeholder: "The eastern frontier ride",
    },
    groupSizeMax: {
      label: "Most riders on one departure",
      help: "Counting riders, not pillions.",
      half: true,
    },
  },
  events: {
    name: {
      label: "Event name",
      help: "As people search for it.",
      placeholder: "Hornbill Festival",
    },
    strapline: {
      label: "One-line summary",
      help: "Shown under the name on the calendar and the event tiles.",
      placeholder: "All sixteen Naga tribes, ten days, one heritage village",
    },
    startDate: {
      label: "First day of the event",
      help: "The calendar on the events page marks every day from this one to the last day.",
      half: true,
    },
    endDate: {
      label: "Last day of the event",
      help: "The same as the first day for a one-day event.",
      half: true,
    },
    venue: {
      label: "Venue",
      placeholder: "Naga Heritage Village, Kisama",
      half: true,
    },
    locality: {
      label: "Town or area",
      help: "Short — it sits beside the dates.",
      placeholder: "Kohima",
      half: true,
    },
    category: {
      label: "Kind of event",
      help: "Used for the filter above the event tiles.",
      half: true,
    },
    fromPrice: {
      label: "Cheapest ticket (₹)",
      help: "Set automatically from the tickets below once there are any. 0 means free entry.",
      half: true,
    },
    featured: {
      label: "Show on the homepage",
      help: "In the festivals row. A few at a time.",
    },
  },
  "rental-bikes": {
    name: {
      label: "Model",
      help: "As the manufacturer writes it, because that is what a rider searches for.",
      placeholder: "Royal Enfield Classic 350",
    },
    strapline: {
      label: "One-line summary",
      help: "A single sentence under the name. What it is like to ride, not what it is.",
      placeholder: "The one everybody pictures. Heavy, steady, happy at 60.",
    },
    category: {
      label: "Kind of two-wheeler",
      help: "How a rider shops: something automatic for the city, or something that will get to Tawang.",
      half: true,
    },
    status: {
      label: "Is it on the site?",
      help: "Draft keeps it off beepdrive.in. Nothing can be hired until this says published.",
      half: true,
    },
    featured: {
      label: "Show on the BeepDrive homepage",
      help: "Only a few at a time, or none of them stand out.",
    },
  },
  activities: {
    groupSizeMax: { label: "Most guests at once", half: true },
    distanceKm: {
      label: "Distance on foot or by road",
      help: "In kilometres. Put 0 if nobody really goes anywhere.",
      half: true,
    },
  },
};

/** The guide for one field, resource-specific wording winning. */
export function fieldGuide(resource: string, key: string): FieldGuide {
  return BY_RESOURCE[resource]?.[key] ?? FIELDS[key] ?? {};
}

export type FieldGroup = {
  id: string;
  title: string;
  blurb?: string;
  fields: FieldDescriptor[];
};

/**
 * Sort the descriptors into sections.
 *
 * Returns only sections that have fields, so a resource without a host or a
 * price does not render an empty heading. The order within a section is this
 * file's, not the API's — that is the point of it.
 */
export function groupFields(fields: FieldDescriptor[]): FieldGroup[] {
  const remaining = new Map(fields.map((f) => [f.key, f]));
  const out: FieldGroup[] = [];

  for (const group of GROUPS) {
    const picked: FieldDescriptor[] = [];
    for (const key of group.keys) {
      const field = remaining.get(key);
      if (field) {
        picked.push(field);
        remaining.delete(key);
      }
    }
    if (picked.length > 0) {
      out.push({
        id: group.id,
        title: group.title,
        blurb: group.blurb,
        fields: picked,
      });
    }
  }

  /*
   * Whatever is left, in the API's own order. Deleting from `remaining` as
   * each is taken is what guarantees a field cannot land in two sections even
   * if `GROUPS` lists it twice.
   */
  if (remaining.size > 0) {
    out.push({ ...OTHER, fields: [...remaining.values()] });
  }

  return out;
}
