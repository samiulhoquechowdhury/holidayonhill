/**
 * Stock photography, standing in until the fleet is photographed.
 *
 * TEMPORARY, and built to disappear on its own: every lookup here is a
 * *fallback*. The moment the office uploads a bike's own photograph in the
 * admin, `bike.image` is set and that wins everywhere — nothing in this file
 * has to be edited or deleted for the real pictures to take over.
 *
 * ## Where they come from
 *
 * Each bike photo is of the same model as the bike it stands in for, not a
 * generic motorcycle — a customer who books a Splendor should see a
 * Splendor. Two sources:
 *
 *  - Pexels, under the Pexels licence (free for commercial use, no credit
 *    required; credited anyway on /credits).
 *  - Wikimedia Commons, where the licence is CC0, CC BY or CC BY-SA. The BY
 *    licences *require* the credit, which is why every Commons entry carries
 *    `author` and `license` and the bike page prints them under the photo.
 *
 * All files are re-encoded to WebP under `public/stock/`, at 1800px and
 * 800px, so nothing is hot-linked and the grid loads the small one.
 */

export type StockPhoto = {
  /** Path under `public/`, without the size suffix or extension. */
  file: string;
  alt: string;
  /** Empty where the source page does not name the photographer. */
  author: string;
  license: "Pexels" | "CC0" | "CC BY 4.0" | "CC BY-SA 3.0" | "CC BY-SA 4.0";
  source: string;
  /** Where the subject sits, for `object-position`. */
  focus?: string;
};

/** Does this licence oblige us to print the credit next to the photo? */
export function needsCredit(p: StockPhoto): boolean {
  return p.license.startsWith("CC BY");
}

export const src = (p: StockPhoto) => `/stock/${p.file}.webp`;
export const srcSmall = (p: StockPhoto) => `/stock/${p.file}-800.webp`;

/** Keyed by the bike's slug in the API. */
export const BIKE_STOCK: Record<string, StockPhoto> = {
  "honda-activa-6g": {
    file: "honda-activa-6g",
    alt: "A black Honda Activa scooter parked on a red-earth track",
    author: "Adityamadhav83",
    license: "CC BY-SA 3.0",
    source:
      "https://commons.wikimedia.org/wiki/File:Honda_Activa_Scooter_at_Bakkannapalem.JPG",
  },
  "tvs-jupiter-125": {
    file: "tvs-jupiter-125",
    alt: "A bronze TVS Jupiter scooter, side on",
    author: "SnapMeUp",
    license: "CC BY 4.0",
    source: "https://commons.wikimedia.org/wiki/File:TVS_Jupiter_Scooter.jpg",
  },
  "hero-splendor-plus": {
    file: "hero-splendor-plus",
    alt: "A black Hero Splendor parked on a hillside road",
    author: "Mick Latter",
    license: "Pexels",
    source: "https://www.pexels.com/photo/hero-splendor-motorbike-15408973/",
  },
  "bajaj-pulsar-125": {
    file: "bajaj-pulsar-125",
    alt: "A red and black Bajaj Pulsar 125 on its stand",
    author: "Kolomoiskii",
    license: "CC0",
    source: "https://commons.wikimedia.org/wiki/File:Bajaj_pulsar_NS_125.jpg",
  },
  "royal-enfield-classic-350": {
    file: "royal-enfield-classic-350",
    alt: "A black Royal Enfield Classic 350 in long grass under a tree",
    author: "Lalak Katiyar",
    license: "Pexels",
    source:
      "https://www.pexels.com/photo/royal-enfield-classic-350-reborn-14935456/",
  },
  "royal-enfield-meteor-350": {
    file: "royal-enfield-meteor-350",
    alt: "A turquoise Royal Enfield Meteor 350 cruiser, side on",
    author: "UliBe43",
    license: "CC0",
    source:
      "https://commons.wikimedia.org/wiki/File:Royal_Enfield_Meteor_2021-3.jpg",
  },
  "royal-enfield-himalayan-450": {
    file: "royal-enfield-himalayan-450",
    alt: "A Royal Enfield Himalayan 450 loaded with luggage on a green field",
    author: "",
    license: "Pexels",
    source:
      "https://www.pexels.com/photo/off-road-motorcycle-with-luggage-on-green-landscape-30735059/",
    focus: "50% 60%",
  },
  "hero-xpulse-200": {
    file: "hero-xpulse-200",
    alt: "A Hero XPulse 200 on a forest track",
    author: "Satyabrata sm",
    license: "Pexels",
    source:
      "https://www.pexels.com/photo/a-hero-xpulse-200-motorcycle-12992447/",
    focus: "50% 70%",
  },
  "ola-s1-pro": {
    file: "ola-s1-pro",
    alt: "A red Ola S1 Pro electric scooter",
    author: "SnapMeUp",
    license: "CC BY-SA 4.0",
    source:
      "https://commons.wikimedia.org/wiki/File:OLA_S1_Pro_Gen_1_Electric_Scooter.jpg",
  },
};

/**
 * Atmosphere: the riding, not the bikes. Used where a section needs a
 * picture of the experience rather than of a particular machine — so none of
 * these sits beside a price.
 */
export const SCENES = {
  night: {
    file: "scene-night-rider",
    alt: "A rider on a motorcycle under a city flyover at night, tail-light glowing",
    author: "Roberto Lee Cortes",
    license: "Pexels",
    source:
      "https://www.pexels.com/photo/person-on-motorbike-at-night-17506588/",
    focus: "50% 55%",
  },
  dusk: {
    file: "scene-pov-dusk",
    alt: "The view over a motorcycle's handlebars down a road at dusk",
    author: "Alexey Demidov",
    license: "Pexels",
    source:
      "https://www.pexels.com/photo/person-driving-a-motorcycle-at-night-9867727/",
  },
  highPass: {
    file: "scene-ladakh-pov",
    alt: "Looking over a Himalayan's handlebars down an empty mountain road",
    author: "",
    license: "Pexels",
    source: "https://www.pexels.com/photo/a-motorcycle-on-a-road-12900277/",
  },
  teaRoad: {
    file: "scene-tea-road",
    alt: "Two riders coming down a road between tea gardens",
    author: "",
    license: "Pexels",
    source:
      "https://www.pexels.com/photo/motorcycle-on-a-country-road-18962012/",
    focus: "50% 70%",
  },
  scooterCurve: {
    file: "scene-scooter-curve",
    alt: "A scooter leaning into a bend on a hill road",
    author: "",
    license: "Pexels",
    source:
      "https://www.pexels.com/photo/motorcyclist-leaning-on-curve-in-scenic-mountain-road-35213781/",
  },
  sunset: {
    file: "scene-sunset-rider",
    alt: "A rider with the headlight on, on a dirt road under a red sunset",
    author: "",
    license: "Pexels",
    source:
      "https://www.pexels.com/photo/motorcycle-on-road-at-sunset-10249087/",
  },
  tank: {
    file: "scene-tank-detail",
    alt: "The tank and engine of a Royal Enfield, close up",
    author: "Vimal kumar Singh",
    license: "Pexels",
    source:
      "https://www.pexels.com/photo/royal-enfield-classic-350-review-27545240/",
  },
} satisfies Record<string, StockPhoto>;
