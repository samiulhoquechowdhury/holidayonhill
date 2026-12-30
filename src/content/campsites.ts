import type { StateSlug } from "./types";

/**
 * Campsites — the seed source only.
 *
 * The live copy is in Postgres (`campsites`) and the office edits it from the
 * dashboard; `scripts/dump-content.ts` reads this file to populate a fresh
 * database. Editing it changes nothing on the site until a re-seed.
 *
 * ## What is claimed here, and what is deliberately not
 *
 * These are six real places and the copy sticks to what is true of the
 * ground itself: where it is, roughly how high, what the surface is, how far
 * it is from where a vehicle stops, and when the weather allows it. Those
 * are checkable facts about geography.
 *
 * **Nothing is claimed about facilities, prices or permission.** Every
 * `facilities` list is empty and every `fromPrice` is null, because we have
 * not been told, and inventing "toilet block, water 50m" about a real valley
 * would send somebody up a hill at dusk expecting a tap. An empty list
 * renders as "nothing — bring everything", which is both the honest
 * description and the safe one.
 *
 * **They seed as drafts.** A campsite is an assertion that you may pitch
 * there, and that belongs to somebody who knows the place rather than to
 * this file. The office publishes each one once it is checked.
 *
 * **No photographs.** Per the standing rule on imagery: these are left empty
 * for real pictures to be placed, rather than filled with stock shots of
 * tents that are not these tents in a landscape that is not this one.
 */
export type Campsite = {
  slug: string;
  name: string;
  strapline: string;
  state: StateSlug;
  locality: string;
  /** Where you leave the vehicle. Often not the same place at all. */
  nearestTown: string;
  /** Riverbank, ridge, forest clearing, meadow, lakeside. */
  ground: string;
  /** Metres. Null where it is near enough to sea level not to matter. */
  altitude: number | null;
  access: string;
  intro: string;
  /** What is there. Empty is a legitimate and common answer. */
  facilities: string[];
  /** What is not there, said outright. */
  bring: string[];
  bestMonths: string[];
  maxTents: number | null;
  /** Null means "ask us". Never default it to a number. */
  fromPrice: number | null;
  /** Null until a real photograph is placed. */
  image?: string | null;
  images?: string[];
  heroAlt: string;
};

export const campsites: Campsite[] = [
  {
    slug: "dzukou-valley",
    name: "Dzükou Valley",
    strapline: "A high meadow that turns to lilies after the rains",
    state: "nagaland",
    locality: "Southern Angami hills, on the Manipur line",
    nearestTown: "Kohima",
    ground: "Meadow, in a fold between two ridges",
    altitude: 2438,
    access:
      "A climb of two to three hours from the Viswema or Jakhama trailheads. Everything you camp with is carried up on your back.",
    intro:
      "A valley floor of tough bamboo grass at about 2,400 metres, cut by a stream that runs cold all year and freezes at the edges in January. The ground is level and the wind comes down the valley at night, which is the thing people underestimate. In late June the slopes above come out in Dzükou lilies, which is the one week of the year the valley is busy.",
    facilities: [],
    bring: [
      "All drinking water, or a way to treat the stream",
      "A stove — open fires are not lit on this grass",
      "A bag rated for near-freezing nights, even in summer",
    ],
    bestMonths: ["June", "July", "September", "October", "November"],
    maxTents: null,
    fromPrice: null,
    heroAlt: "",
  },
  {
    slug: "shnongpdeng",
    name: "Shnongpdeng",
    strapline: "On the bank of a river you can see the bottom of",
    state: "meghalaya",
    locality: "Umngot river, West Jaintia Hills",
    nearestTown: "Dawki",
    ground: "Shingle and sand, a few metres above the water",
    altitude: 90,
    access: "Vehicles reach the bank. Nothing is carried far.",
    intro:
      "The Umngot runs so clear through the dry months that a boat on it photographs as though it were in mid-air, which is why you have seen this river before. Camping is on the shingle above the waterline. It is low, close to the Bangladesh border, and warm at night when the hills are not — the opposite problem to most of this list.",
    facilities: [],
    bring: ["Shade", "Insect repellent, and a net if you feel strongly"],
    bestMonths: [
      "October",
      "November",
      "December",
      "January",
      "February",
      "March",
    ],
    maxTents: null,
    fromPrice: null,
    heroAlt: "",
  },
  {
    slug: "mechuka",
    name: "Mechuka",
    strapline: "A wide valley most of the country has never heard of",
    state: "arunachal-pradesh",
    locality: "Shi-Yomi district, near the McMahon Line",
    nearestTown: "Aalo",
    ground: "Open grass beside the Siyom, pine on the slopes above",
    altitude: 1900,
    access:
      "A long drive — most of a day from Aalo on a road that the monsoon regularly takes back. The valley floor itself is flat and drivable.",
    intro:
      "A broad valley at about 1,900 metres with a river down the middle, a Memba monastery on a rise above it and the border a short distance north. The remoteness is the whole character of the place and also the main thing to plan around: this is not somewhere to arrive at without having allowed the road a day of slack.",
    facilities: [],
    bring: ["Everything, and a day of margin for the road"],
    bestMonths: ["March", "April", "May", "October", "November"],
    maxTents: null,
    fromPrice: null,
    heroAlt: "",
  },
  {
    slug: "reiek",
    name: "Reiek",
    strapline: "A ridge above the cloud, with Mizoram laid out under it",
    state: "mizoram",
    locality: "Reiek Tlang, west of the capital",
    nearestTown: "Aizawl",
    ground: "Cleared ground under pine, below the summit rock",
    altitude: 1465,
    access:
      "About an hour and a half by road from Aizawl, then a short walk. The summit is a further climb of twenty minutes or so.",
    intro:
      "A forested peak of around 1,465 metres with a sheer face on one side and a view that on a clear winter morning reaches the plains of Bangladesh. The cloud sits below the ridge rather than on it for much of the cold season, which is the reason to be up there at dawn rather than at lunchtime.",
    facilities: [],
    bring: ["Warm layers for the night — the ridge is colder than Aizawl"],
    bestMonths: ["October", "November", "December", "January", "February"],
    maxTents: null,
    fromPrice: null,
    heroAlt: "",
  },
  {
    slug: "nameri",
    name: "Nameri",
    strapline: "Forest edge on the Jia Bhoroli, with the hills behind it",
    state: "assam",
    locality: "Jia Bhoroli river, Sonitpur district",
    nearestTown: "Tezpur",
    ground: "Grass under tall trees, set back from the river",
    altitude: 100,
    access: "Reached by road. The river is a short walk from the ground.",
    intro:
      "The Assam side of a forest that continues north into Arunachal as Pakke. The Jia Bhoroli comes out of the hills fast and cold here, and the birds are the reason most people come — this is one of the few places in India where the white-winged wood duck is seen with any regularity. It is low and humid, and the park has its own seasons and rules.",
    facilities: [],
    bring: ["A net", "Binoculars, if birds are any part of the point"],
    bestMonths: ["November", "December", "January", "February", "March"],
    maxTents: null,
    fromPrice: null,
    heroAlt: "",
  },
  {
    slug: "yuksom",
    name: "Yuksom",
    strapline: "Where the Kangchenjunga treks start, and a good place to stop",
    state: "sikkim",
    locality: "West Sikkim, at the foot of the Dzongri trail",
    nearestTown: "Geyzing",
    ground: "Clearing in mixed forest, on terraced ground",
    altitude: 1780,
    access:
      "Road reaches the village. The trail to Dzongri begins at the far end of it.",
    intro:
      "The first capital of Sikkim, at about 1,780 metres, and the roadhead for the Dzongri and Goecha La treks. Camping here is usually either the night before walking up or the night after coming down, and it is worth a day of its own — the Norbugang coronation throne and Dubdi monastery are both a walk from the village.",
    facilities: [],
    bring: ["Warm layers", "Rain gear in any month"],
    bestMonths: ["March", "April", "May", "October", "November", "December"],
    maxTents: null,
    fromPrice: null,
    heroAlt: "",
  },
];

export function getCampsites(): Campsite[] {
  return campsites;
}
