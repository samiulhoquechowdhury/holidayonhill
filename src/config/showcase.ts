/**
 * Mock photography and footage.
 *
 * TEMPORARY. Every URL in this file points at a third-party placeholder while
 * the client's own shoot is outstanding (open question 2 in the brief). None
 * of it is Northeast India — it is stock chosen to carry the right *grade* and
 * the right subject class, so the layout can be judged on composition now and
 * re-shot against later.
 *
 * The swap is one edit per entry. Drop the real file under `public/media/`,
 * change the string to its path, delete the matching `remotePatterns` host in
 * next.config.ts when the last remote URL is gone. Nothing else moves: every
 * consumer goes through `Media`, which holds the aspect ratio either way, so
 * there is no layout shift and no CLS when the real photography lands.
 *
 * See MEDIA.md for the encode targets the real assets have to meet.
 */

/**
 * Unsplash's imgix endpoint. Crop and quality are applied per call site.
 *
 * Exported so other placeholder sets — `config/creators.ts` — build their
 * URLs the same way rather than writing the query string out again. When the
 * real photography lands and this file goes, there is one shape to delete.
 */
export const shot = (id: string) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&q=80`;

/**
 * Hero footage: the client's own reel, played one clip after the other.
 *
 * Encoded from the 4K masters to 1280px H.264, 24fps, no audio track,
 * `+faststart` so playback begins before the file has finished downloading.
 * That puts each clip at 2–3.3MB, inside the ≤4MB budget in MEDIA.md.
 *
 * `first` is the opening frame of the first clip, exported as a 22KB WebP.
 * It is the only thing painted before the footage plays, and because it *is*
 * that footage's first frame, the hand-over to video is invisible — there is
 * no separate photograph that flashes and gets replaced.
 */
export const heroReel = {
  clips: [
    { src: "/video/hero-1.mp4", place: "Northeast India" },
    { src: "/video/hero-2.mp4", place: "Khasi Hills, Meghalaya" },
  ],
  first: "/video/hero-1-first.webp",
  alt: "A still lake under forested hills, then a waterfall dropping into a gorge in Meghalaya",
} as const;

/**
 * The motorcycle index's reel.
 *
 * Rider's-eye, over the handlebars, on a green road that keeps turning. Three
 * reasons it is this clip and not one of the several better-lit alternatives:
 * the point-of-view shot puts the visitor on the bike rather than watching
 * someone else on one, the road bends — which is what the riding in this
 * region actually is — and the grade is lush rather than the bare-tree winter
 * light most stock motorcycle footage is shot in, so it sits beside the rest
 * of the site's photography instead of fighting it.
 *
 * The `sd_960_540` rendition, 3.3MB, inside the ≤4MB encode budget in
 * MEDIA.md. The 720p file is 5.1MB and was the largest request on this page
 * by an order of magnitude. The real encode has to meet the same ceiling.
 */
export const motoFilm = {
  src: "https://videos.pexels.com/video-files/2519660/2519660-sd_960_540_24fps.mp4",
  poster: shot("1558981806-ec527fa84c39"),
  alt: "A rider's view over the handlebars on a curving forest road",
} as const;

/**
 * The eight states, keyed by slug. This is a lookup, not a running order —
 * `content/destinations.ts` owns the order the site lists them in.
 */
export const stateShots: Record<string, string> = {
  // River, country boat, palms — the closest thing in the pool to the
  // Brahmaputra. Was a rowing boat on Lago di Braies in the Dolomites.
  assam: shot("1590050752117-238cb0fb12b1"),
  meghalaya: shot("1470071459604-3b5ec3a7fe05"),
  "arunachal-pradesh": shot("1544735716-392fe2489ffa"),
  nagaland: shot("1516450360452-9312f5e86fc7"),
  // A covered market, which is at least the right subject: Ima Keithel is
  // the thing Imphal is known for. Was the Karaweik barge in Yangon.
  manipur: shot("1533900298318-6b8da08a523e"),
  // A dusk ridge line, for a state of ridge-top towns. Was Mount Bromo,
  // which is a volcano in Java.
  mizoram: shot("1483728642387-6c3bdd6c93e5"),
  // Forest and low hills, for the Jampui ridge. This one has now been wrong
  // twice — first the Taj Mahal, then a plate of samosas — because both
  // times the frame was chosen from a filename and a comment rather than by
  // looking at it. Every entry in this map has now been looked at.
  tripura: shot("1449158743715-0a90ebb6d2d8"),
  sikkim: shot("1571401835393-8c5f35328320"),
};

/**
 * One frame per kind of room, for the stay options in the itinerary.
 *
 * Keyed by `StayOption["kind"]` rather than written out on each of the sixty
 * stays, because these are placeholders: sixty lines pointing at six
 * photographs is sixty lines to delete when the real ones arrive, and a
 * `kind` already says what sort of room it is. A specific entry can still
 * override it — `stay()` takes an explicit image — which is how the real
 * photography will land, one property at a time.
 *
 * Every one of these has been looked at. Two of the candidates were a
 * tropical resort pool and a four-poster over an infinity pool, which are the
 * wrong hemisphere for a homestay in the Khasi hills; they are not here.
 */
export const roomShots: Record<string, string> = {
  included: shot("1631049307264-da0ec9d70304"), // a plain, modern hotel room
  hotel: shot("1618773928121-c32242e63f39"), // warmer, lamps lit
  homestay: shot("1611892440504-42a792e24d32"), // timber, lived-in
  heritage: shot("1590490360182-c33d57733427"), // period room, drapes, sofa
  lodge: shot("1445019980597-93fa8acb246c"), // beds facing the mountains
  camp: shot("1596394516093-501ba68a0ba6"), // a bed on a deck above water
};

/**
 * Three more views per kind of room, for the thumbnail strip in the room
 * dialog. The hero in `roomShots` is the first frame; these follow it.
 *
 * ## What these are, and what they are not
 *
 * They are **per kind, not per property** — exactly like the hero above them,
 * and for the same reason: there is no real photography yet, so a hotel room
 * in Guwahati and a hotel room in Dimapur show the same four frames. That is
 * already true of the single image and the strip does not make it more true.
 * It does make it more *visible*, which is the honest trade: four frames of
 * one anonymous hotel read as a room you can look around, and the real set
 * drops in through `StayOption.gallery` one property at a time without
 * touching this file or the component.
 *
 * They are not four pictures of the same bed. The strip exists to answer the
 * questions a single hero cannot — is there a proper bathroom, is there
 * anywhere to sit, what does the building look like from outside — so each
 * kind gets a different *subject* in each frame rather than a different
 * angle on the same one. Four bedrooms in a row would look like a gallery
 * and tell you nothing.
 *
 * Every one of these eighteen was looked at before it went in, at the size
 * it renders, and six candidates were thrown out at that step: a "library"
 * that was a red neon lobby bar, a "sunlit lobby" that was almost black, a
 * "veranda" that was unreadable roof beams, an atrium so loud it read as a
 * shopping centre, a chalet that read unmistakably Swiss, and a riverside
 * camp that was a flooded quarry. Alt text is not a photograph.
 *
 * Still placeholder, still Unsplash, still going when the shoot lands — see
 * MEDIA.md. None is reused anywhere else in this file or in `creators.ts`,
 * `dining.ts` or `day-options.ts`.
 */
export const roomGalleries: Record<string, string[]> = {
  included: [
    shot("1584622650111-993a426fbf0a"), // the bathroom: white, plain, a shower
    shot("1759038086832-795644825e3a"), // reception and the chairs by it
    shot("1628414233354-bec86a0e35ce"), // a chair at the window
  ],
  hotel: [
    shot("1587527901949-ab0341697c1e"), // marble bathroom, glass shower
    shot("1775866914943-ba1415a35afc"), // the lobby, tall and lit
    shot("1780488792974-61efba45089d"), // a window seat to read in
  ],
  homestay: [
    shot("1636647511729-6703539ba71f"), // somebody cooking, in the kitchen
    shot("1792060025709-6a413b1a0a5b"), // the house, timber, from the garden
    shot("1792782418351-77a679ef408b"), // two chairs out on the deck
  ],
  heritage: [
    shot("1781010080417-240b32d76d63"), // the staircase, carpeted, chandelier
    shot("1507652313519-d4e9174996dd"), // a freestanding bath
    shot("1712063680618-c1883afb1a5a"), // the hall, on a chequerboard floor
  ],
  lodge: [
    shot("1775283537748-4fc2b5fb28c0"), // the balcony, over forest
    shot("1783099994017-f17c0f56d5a0"), // a table outside, hills behind it
    shot("1785245647104-8b068b15794b"), // a shelter on the lawn
  ],
  camp: [
    shot("1738838072982-d0e578967643"), // a tent on grass above the river
    shot("1657664069074-8b245ee46be9"), // a tent pitched over a rocky stream
    shot("1787707268367-7cc65f890f58"), // canvas in the trees, water below
  ],
};

/**
 * One frame per activity, and every one of them is its own.
 *
 * These used to be borrowed from the state and journey sets, so the food walk
 * and Manipur shared a market, the ropeway and Mizoram shared a dusk ridge,
 * and the cruise and Assam shared a boat. On a page whose whole job is to
 * show eleven *different* things to do, the same picture appearing twice is
 * the fastest way to make eleven look like six.
 *
 * Each was chosen against its own subject and looked at before it went in —
 * a woman at a loom for Sualkuchi, a rhino in grass for Pobitora, a heron in
 * lilies for Deepor Beel, cable cars over water for the ropeway. None is
 * reused anywhere else in this file or in `creators.ts`, `dining.ts` or
 * `day-options.ts`.
 *
 * Still mock, still Unsplash, still to be replaced by the real shoot — see
 * MEDIA.md. But wrong-and-distinct is a better placeholder than
 * wrong-and-repeated: it holds the right shape for the page.
 */
export const activityShots: Record<string, string> = {
  // A boat of people on a wide river at sunset, flags up.
  "brahmaputra-sunset-cruise": shot("1763046198598-fc3a0892261a"),
  // A ferry crossing under a warm sky — Umananda is reached by one.
  "umananda-island": shot("1789549766299-cdabd48c1682"),
  // A temple silhouette against a dawn sky.
  "kamakhya-dawn": shot("1541173061692-bbec3dc2bf85"),
  // A one-horned rhino in grass, which is the entire point of Pobitora.
  "pobitora-safari": shot("1465471765877-2e7a264830d5"),
  // A heron standing among lilies.
  "deepor-beel-birding": shot("1528164646014-c17e20821ec2"),
  // A weaver at a handloom.
  "sualkuchi-silk": shot("1638310533874-6c124c012e1d"),
  // Still water running through forest.
  "chandubi-lake": shot("1654206824840-eecae3005323"),
  // A cook working a street stall.
  "guwahati-food-walk": shot("1552912470-ee2e96439539"),
  // Brick temple ruins with carved figures.
  "madan-kamdev": shot("1771847329330-3c0540ca9315"),
  // A dome in morning mist. Hajo holds both a temple and a mosque.
  "hajo-trail": shot("1519955045385-7cdb8e07c76f"),
  // Cable cars strung over water.
  "guwahati-ropeway": shot("1786619377490-c08d9f93e1d2"),
};

/**
 * Featured trips, by position rather than by state.
 *
 * Deliberately not keyed off `stateShots`: two of the three featured tours
 * start in Assam, so keying by state put the same photograph on two cards
 * sitting in the same bento. A reader reads that as a bug, not as a theme.
 * The state is still identified — by the knockout name and by the colour of
 * the chip — so nothing is lost by giving each card its own frame.
 */
export const tourShots = [
  shot("1476514525535-07fb3b4ae5f1"), // river, from a boat
  shot("1470071459604-3b5ec3a7fe05"), // green hills under cloud
  shot("1533130061792-64b345e4a833"), // late light on a high ridge
  shot("1523592121529-f6dde35f079e"), // a walker on a green ridge
  shot("1483728642387-6c3bdd6c93e5"), // dusk over a dark range
];

/**
 * How you travel. Five, matching the planner's party types.
 *
 * `family` is the odd one out and the one to re-shoot first: the other four
 * can carry a landscape with a person in it, but a family card that does not
 * visibly contain a child is not making the promise the card is there to
 * make. Two adults and two children on a village path, not a resort pool.
 */
export const journeyShots = {
  couple: shot("1501785888041-af3ef285b470"),
  honeymoon: shot("1439853949127-fa647821eba0"),
  family: shot("1478131143081-80f7f84ca84d"),
  group: shot("1503220317375-aaad61436b1b"),
  solo: shot("1558981806-ec527fa84c39"),
} as const;

/** Rotated through the featured cards in order, so no two neighbours match. */
export const motoShots = [
  shot("1558981806-ec527fa84c39"),
  shot("1483728642387-6c3bdd6c93e5"),
  shot("1626621341517-bbf3d9990a23"),
];

/**
 * Homestays. Timber, forest and water — never a hotel room.
 *
 * The obvious stock for "accommodation" is a white-linened hotel suite, and
 * it is exactly wrong here: the entire argument of that section is that these
 * are houses people live in. A resort bedroom on a homestay card contradicts
 * the copy sitting beside it, which is worse than no photograph at all.
 */
export const stayShots = [
  shot("1611892440504-42a792e24d32"), // warm timber room, lamps lit
  shot("1449158743715-0a90ebb6d2d8"), // a cabin alone in forest
  shot("1618773928121-c32242e63f39"), // a lamp-lit room at night
  shot("1470071459604-3b5ec3a7fe05"), // the valley it stands in
];

/**
 * Festivals. People, not scenery — this is the one section on the page that
 * is about a crowd, and every frame here has one in it.
 */
export const eventShots = [
  shot("1516450360452-9312f5e86fc7"), // a crowd under stage light
  shot("1547153760-18fc86324498"), // a dancer mid-turn
  shot("1533900298318-6b8da08a523e"), // a market in full swing
];

export const journalShots = [
  shot("1519681393784-d120267933ba"),
  shot("1609920658906-8223bd289001"),
  shot("1517824806704-9040b037703b"),
];

/**
 * The pill-shaped images set inside the hero headline. Three, small, and
 * cropped square — they are read as punctuation inside a sentence, not as
 * photographs, so the subject has to survive being 64px wide.
 */
export const headlineChips = [
  {
    src: shot("1506905925346-21bda4d32df4"),
    alt: "Peaks standing above cloud",
  },
  { src: shot("1571401835393-8c5f35328320"), alt: "Prayer flags over a pass" },
  { src: shot("1558981806-ec527fa84c39"), alt: "A rider on an empty road" },
] as const;

/**
 * Culture, food and people — the colour in the page.
 *
 * Landscape photography of the Northeast is overwhelmingly green and grey,
 * and a page built only from it goes cold however bright the palette around
 * it is. These are the frames that carry actual saturation: a dancer in
 * yellow, a thali, a market, prayer flags. They are placed deliberately in
 * the sections that need warming rather than sprinkled evenly.
 */
export const culture = {
  dancer: shot("1547153760-18fc86324498"),
  thali: shot("1567337710282-00832b415979"),
  market: shot("1533900298318-6b8da08a523e"),
  prayerFlags: shot("1571401835393-8c5f35328320"),
  crowd: shot("1516450360452-9312f5e86fc7"),
  street: shot("1601050690597-df0568f70950"),
} as const;

/** Editorial stills used by the statement sections and the parallax rows. */
export const editorial = {
  summit: shot("1533130061792-64b345e4a833"),
  ridgeRoad: shot("1470071459604-3b5ec3a7fe05"),
  nightRange: shot("1519681393784-d120267933ba"),
  duskMountain: shot("1483728642387-6c3bdd6c93e5"),
  riverBoat: shot("1476514525535-07fb3b4ae5f1"),
  forestStream: shot("1609920658906-8223bd289001"),
} as const;

/**
 * Region fallbacks for `Media`.
 *
 * Every photograph on the site that has not been given an explicit `src`
 * resolves through here, keyed by the weave region the call site already
 * declares. That is what dresses the inner pages — tours, destinations,
 * homestays, events, the journal — without touching thirty files: they were
 * already passing `region`, so they get a subject-appropriate frame for free.
 *
 * Two entries per region, chosen by the seed, so a grid of eight cards from
 * one state does not repeat a single photograph eight times.
 *
 * The moment a call site is given a real `src`, this is bypassed for it. When
 * every call site has one, delete this map.
 */
/**
 * Two more frames every region can fall back on.
 *
 * Not for variety's sake. A destination page renders its hero, its editorial
 * still and six or seven cards, *all* from the same region — so with two
 * options per region each one appeared four or five times on a single screen,
 * which reads as a broken image loop rather than as a theme. It also had a
 * second-order effect worth naming: the hero's URL appeared again further
 * down on a lazily-loaded card, and Next matches its "this was your LCP and
 * it is not priority" check by URL, so it warned about an image that *was*
 * marked priority.
 *
 * These are deliberately unplaceable — a lit ridge and a night range — so
 * they can sit under any of the eight without claiming to be somewhere they
 * are not. They go when the real photography lands and every record has its
 * own file.
 *
 * The first pair here were a photograph of a pair of trainers on a black
 * background and a tropical beach, because they were picked from an image id
 * without anyone looking at the image. Both of these have been looked at.
 */
const REGION_FILL = [
  shot("1533130061792-64b345e4a833"),
  shot("1519681393784-d120267933ba"),
];

const REGION_MOCKS: Record<string, string[]> = {
  assam: [
    shot("1476514525535-07fb3b4ae5f1"),
    shot("1590050752117-238cb0fb12b1"),
    ...REGION_FILL,
  ],
  meghalaya: [
    shot("1470071459604-3b5ec3a7fe05"),
    shot("1609920658906-8223bd289001"),
    ...REGION_FILL,
  ],
  arunachal: [
    shot("1544735716-392fe2489ffa"),
    shot("1626621341517-bbf3d9990a23"),
    ...REGION_FILL,
  ],
  nagaland: [
    shot("1516450360452-9312f5e86fc7"),
    shot("1547153760-18fc86324498"),
    ...REGION_FILL,
  ],
  manipur: [
    shot("1490077476659-095159692ab5"),
    shot("1533900298318-6b8da08a523e"),
    ...REGION_FILL,
  ],
  mizoram: [
    shot("1523592121529-f6dde35f079e"),
    shot("1449158743715-0a90ebb6d2d8"),
    ...REGION_FILL,
  ],
  tripura: [
    shot("1548013146-72479768bada"),
    shot("1477587458883-47145ed94245"),
    ...REGION_FILL,
  ],
  sikkim: [
    shot("1571401835393-8c5f35328320"),
    shot("1501785888041-af3ef285b470"),
    ...REGION_FILL,
  ],
  neutral: [
    shot("1483728642387-6c3bdd6c93e5"),
    shot("1533130061792-64b345e4a833"),
    ...REGION_FILL,
  ],
};

/**
 * Picks a stable mock for a region. `seed` is the same string the weave
 * placeholder used, so a given card keeps the same photograph across renders
 * and across builds — a card whose picture changes on refresh looks broken.
 */
export function mockFor(region: string, seed: string): string | undefined {
  const options = REGION_MOCKS[region] ?? REGION_MOCKS.neutral;
  if (!options || options.length === 0) return undefined;

  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return options[hash % options.length];
}

/**
 * Faces for the proof band. Portraits, not avatars — a 96px circular crop of
 * a real face is the single cheapest credibility signal on a travel page, and
 * an illustrated avatar is worth nothing.
 */
export const faces = [
  { src: shot("1583407723467-9b2d22504831"), alt: "Ritwik B." },
  { src: shot("1607346256330-dee7af15f7c5"), alt: "Anjali and Dev M." },
  { src: shot("1591019479261-1a103585c559"), alt: "The Lotha family, Kohima" },
] as const;
