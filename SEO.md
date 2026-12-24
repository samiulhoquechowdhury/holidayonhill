# SEO plan — Holiday on Hill

Search strategy for `holidayonhill.com`: a Northeast India tour operator
competing in two different arenas at once — **national demand** ("northeast
india tour package", searched from Delhi, Mumbai, Bengaluru) and **local
presence** (Guwahati/Shillong map results, where the booking decision is often
made on the ground).

This document is written against the site as it actually exists, not a generic
checklist. Every technical item names the file it belongs in.

Last reviewed: 2026-12-15.

---

## 1. Where the site stands today

Credit where due — the foundations are better than most operator sites:

| Already done                                                | Where                   |
| ----------------------------------------------------------- | ----------------------- |
| Dynamic sitemap built from the same accessors the pages use | `src/app/sitemap.ts`    |
| `robots.txt` with transactional surfaces excluded           | `src/app/robots.ts`     |
| Per-page `generateMetadata` on all 11 detail routes         | `src/app/(browse)/**`   |
| `metadataBase`, title template, Open Graph defaults         | `src/app/layout.tsx`    |
| Real URLs, server-rendered HTML, 213 static pages           | build output            |
| Favicon and Apple touch icon                                | `src/app/icon.png` etc. |

**Five concrete gaps**, in the order they cost the most:

1. **No structured data anywhere.** `grep` for `application/ld+json` across
   `src/` returns nothing. This is the single biggest technical gap — details
   in §4.
2. **No `rel="canonical"` tags.** Both the apex and `www` hold certificates.
   The 308 redirect handles most of the risk, but canonicals are the explicit
   signal.
3. **No Open Graph image.** There is no `src/app/opengraph-image.*`, so every
   share on WhatsApp — which is how Indian travel links actually spread —
   renders as a bare text link with no picture.
4. **Sitemap is missing routes.** `/campsites` and its detail pages, and
   `/partner`, are absent from `staticRoutes` in `src/app/sitemap.ts`. The
   campsites are drafts today, so this becomes urgent the moment they publish.
5. **Thin content.** Six journal posts cannot compete for informational
   queries. See §5.

---

## 2. The demand picture

**Read this section with appropriate scepticism.** Most published figures on
Northeast India travel demand come from tour operators publishing their own
booking data as marketing. There is no audited public dataset for 2026. The
numbers below are directional, not reliable.

What multiple independent operators agree on:

- **Assam–Meghalaya circuits of 5–7 days are the highest-demand product**,
  with Sikkim second. Thrillophilia reports this from ~1,800 enquiries in
  Jan–Mar 2026.
- **Kaziranga, Shillong, Gangtok and Tawang** are the four circuit anchors
  that recur across every operator's listings.
- **Jan–March is roughly a third of annual arrivals.** Planning and research
  searches therefore peak **Oct–Dec** — which is now. Content published in
  January is late for the season it is trying to sell.
- **Price bands** cluster at ₹11,999–₹15,000 for 4–5 day Meghalaya trips and
  ₹38,000–₹58,000 for 10–12 day Arunachal circuits.

The strategic read: the site sells exactly the product with the most demand
(Assam–Meghalaya), and holds a genuine differentiator most competitors lack —
**Inner Line Permit handling**. That is a searchable, high-intent, low-competition
topic and it is currently underexploited.

---

## 3. Keyword strategy

### The structural problem to avoid

Every competitor targets the same head terms — "northeast india tour package",
"meghalaya tour package" — against Thrillophilia, MakeMyTrip and
state tourism boards with far more authority. **Competing head-on there is a
losing use of a small site's budget.**

The winnable ground is specific, intent-heavy, and under-served.

### Tier 1 — Win these first (low competition, high intent)

These map to pages that already exist or are cheap to add.

| Query cluster                                                                              | Target page                | Why winnable                                                               |
| ------------------------------------------------------------------------------------------ | -------------------------- | -------------------------------------------------------------------------- |
| inner line permit arunachal / nagaland / mizoram, ILP online apply, ILP documents required | `/ilp`                     | Genuinely confusing topic, thin competition, and the site _does_ the thing |
| dzükou valley trek permit / campsite / best time                                           | `/campsites/dzukou-valley` | Specific place, real information need                                      |
| shnongpdeng camping, umngot river kayaking                                                 | `/campsites/shnongpdeng`   | Named place, low difficulty                                                |
| mechuka / reiek / yuksom camping                                                           | respective campsite pages  | Almost no quality content exists                                           |
| hornbill festival dates / tickets / packages                                               | `/events/[slug]`           | Sharp seasonal spike each December                                         |
| ziro festival / wangala / shad suk mynsiem                                                 | `/events/*`                | Festival queries convert extremely well                                    |
| northeast india homestay booking, meghalaya homestay                                       | `/homestays`               | Clear commercial intent                                                    |

**The ILP cluster is the highest-value opportunity on this site.** It is a real
bureaucratic obstacle, travellers search for it in a state of anxiety, and
solving it positions the business as the obvious operator to book with.

### Tier 2 — Build toward (medium competition)

- `assam meghalaya tour package 7 days` — the money term for the lead product
- `northeast india bike trip / motorcycle expedition`
- `kaziranga safari booking`, `tawang tour package`
- `best time to visit meghalaya / arunachal pradesh`
- `northeast india itinerary 10 days`

### Tier 3 — Long game, do not chase yet

`northeast india tour package`, `meghalaya tourism`, `sikkim tour`. Revisit
after the site has 18+ months of authority and a real backlink profile.

### Modifiers that matter in the Indian market

Append to Tier 1 and 2 terms when writing titles and H1s:

- **`with price` / `cost` / `budget`** — Indian travel search is heavily
  price-led. _Note the tension:_ expeditions are now "price on request" per the
  client's decision, so these modifiers suit tours and homestays, not
  expeditions.
- **`from guwahati` / `from kolkata` / `from delhi`** — origin-city intent
- **`itinerary`, `how many days`, `is it safe`, `solo`, `family`, `couple`**

---

## 4. Technical fixes, in priority order

### 4.1 Structured data — do this first

No JSON-LD exists today. Be realistic about what earns rich results:

**`TouristTrip` will not produce a rich result.** Google has never shipped a
feature for it, and a Google representative stated on the W3C tourism-data list
that Google has "no specific features that exploit" general schema.org markup.
Add it for entity understanding if you like, but do not expect a visual payoff.

Prioritise the types that **do** render:

| Schema                             | Where                                | Payoff                                                                   |
| ---------------------------------- | ------------------------------------ | ------------------------------------------------------------------------ |
| `TravelAgency` (a `LocalBusiness`) | root layout, site-wide               | Knowledge panel, local pack support — **highest value**                  |
| `BreadcrumbList`                   | all detail pages                     | Breadcrumb trail in results, reliable and easy                           |
| `Product` + `Offer`                | `/tours/[slug]`, `/homestays/[slug]` | Price display. **Only where a real price exists** — never on expeditions |
| `Event`                            | `/events/[slug]`                     | Event rich results; strong for festivals                                 |
| `Article`                          | `/journal/[slug]`                    | Article/Top-stories eligibility                                          |
| `FAQPage`                          | `/faq`, `/ilp`                       | Reduced by Google in 2023, still worth having                            |

**Caution on `Review` / `AggregateRating`:** Google now restricts review rich
results to first-party reviews, and fabricating ratings is a manual-action
risk. Do not add rating markup until there are genuine collected reviews.

Implementation: a small `<JsonLd>` component rendering a `<script
type="application/ld+json">`, composed per page type. Validate every type
against the Rich Results Test before shipping.

### 4.2 Canonical tags

Add `alternates: { canonical: ... }` to the root `generateMetadata` and each
detail route, resolved against `metadataBase` (already set to `site.url`).

### 4.3 Open Graph images

Add `src/app/opengraph-image.tsx` using Next's `ImageResponse` for a branded
default, plus per-page images on tours, destinations and events. **This is
higher-impact in India than its usual ranking weight suggests**, because
WhatsApp sharing drives a large share of travel referrals and a link with no
preview image gets markedly fewer taps.

### 4.4 Sitemap completeness

Add `/campsites` and `/partner` to `staticRoutes`, and a `getCampsites()`
block alongside the other dynamic entries, in `src/app/sitemap.ts`. Campsites
are seeded as drafts, so publishing them without this leaves them orphaned.

### 4.5 Search Console and Analytics

Not yet connected. Verify `holidayonhill.com` in Google Search Console
(DNS TXT via Cloudflare is simplest, since we already control that zone),
submit the sitemap, and connect Bing Webmaster Tools. **Without this there is
no measurement and everything below is guesswork.**

### 4.6 Core Web Vitals

The site is statically generated and already fast. Verify after launch with
field data rather than assuming — the unoptimised remote Unsplash images are
the likeliest LCP problem, and they are placeholders due for replacement
anyway.

---

## 5. Content plan

Six journal posts is not enough to rank for informational queries. The
competitors winning Tier 1 terms do so with depth.

**Priority order, each targeting a Tier 1 cluster:**

1. **Inner Line Permit: complete guide** — per-state requirements, documents,
   timelines, costs. Should be the best page on the internet for this.
2. **Dzükou Valley trek guide** — permits, season, what to carry, getting there.
3. **Hornbill Festival guide** — dates, tickets, where to stay. Publish by
   **September** to catch the December spike.
4. **Best time to visit Northeast India** — month-by-month, state-by-state.
5. **Assam–Meghalaya 7-day itinerary** — supports the lead commercial product.
6. **Is Northeast India safe for solo/female travellers** — high-volume,
   trust-building, under-served.

**Internal linking:** every guide should link to the relevant tour, campsite
and destination pages. This is the cheapest ranking lever available and
currently underused.

**On AI-generated filler:** do not. This category is saturated with it, and the
differentiator here is that the operator has actually been to these places.
First-hand detail — which gate at Dzükou, what the Shnongpdeng water is like in
April — is both unfakeable and exactly what earns links.

---

## 6. Local SEO

Distinct from the national game, and often where the booking actually closes.

### Google Business Profile

**The single most consequential setting is the primary category.** Choose
**"Tour operator"**, not "Travel agency" — operators who pick the wrong one
lose searches they should win. Add secondary categories for specific tour types.

Checklist:

- Claim and verify the profile for the real Guwahati/Shillong address.
- **If there is no public office**, configure it as a _service-area business_
  rather than publishing a home address. Keep the service area realistic —
  Google's guidance is roughly a 2-hour drive radius from base, so listing all
  eight states will not help.
- Fill every field: hours, booking URL (→ `holidayonhill.com`), services,
  description.
- **Photos matter disproportionately** in travel. Upload real trip
  photography — which is also still outstanding for the site itself.
- **Post weekly.** GBP posts are underused by competitors.
- **Request reviews after every trip, and reply to all of them.** Review
  volume, recency and owner responses all feed local ranking.

### Citations and directories

Consistent **NAP** (name, address, phone) across: Justdial, Sulekha,
IndiaMART, TripAdvisor, Thrillophilia, state tourism listings, and the
Ministry of Tourism's registry if the operator is registered.

> **Blocker:** NAP consistency is impossible right now. The site still
> publishes `hello@holidaysonwheels.example` and `+91 98640 00000`. Citations
> built on placeholder data actively harm local ranking and are painful to
> correct later. **Fix the contact details before building any citations.**

### Local landing pages

Only worth building where there is genuine distinct content — "Tours from
Guwahati", "Shillong trips". Thin, templated city pages are a liability.

---

## 7. The brand-name conflict — resolved

**Settled 2026-12-17.** The domain and logo both said _Holiday on Hill_ while
the site copy said _Holidays on Wheels_; the name was changed to **Holiday on
Hill** across the site. The rest of this section is kept because it explains
why the consistency matters for everything in §4.1 and §6.

This is an SEO problem, not only a design one. Brand search is usually the
highest-converting traffic a travel business gets, and it cannot accrue to two
names at once: inconsistency splits brand signals, confuses the Knowledge Graph
and undermines the entity consistency that `TravelAgency` markup and GBP both
depend on.

**Settle on one name before investing in links or citations.** Everything in
§4.1 and §6 assumes a single consistent entity name. Given the domain is
registered and the logo is printed, "Holiday on Hill" is the pragmatic choice.

---

## 8. Sequencing

**Before launch promotion**

1. Fix contact details (blocks §6 entirely)
2. Resolve the brand name (§7)
3. Search Console + Analytics (§4.5)
4. Canonicals, sitemap completeness, OG image (§4.2–4.4)

**First month** 5. `TravelAgency` + `BreadcrumbList` structured data (§4.1) 6. Google Business Profile, properly configured (§6) 7. ILP guide — the highest-value single page (§5)

**Months 2–3** 8. Remaining structured data: `Product`, `Event`, `Article` 9. Campsite pages published with real photography 10. Content pieces 2–6, respecting festival lead times

**Ongoing** 11. Weekly GBP posts; review collection after every trip 12. Monthly Search Console review; adjust toward what actually ranks

---

## 9. Measurement

Vanity metrics to ignore: raw impressions, keyword-count reports.

Track instead:

- **Enquiry form submissions by source page** — the site already records
  `source` on enquiries, including `partner`. This is real conversion data.
- **Search Console:** queries where the site ranks 5–20. These are the
  cheapest wins — a page on page two needs a nudge, not a rewrite.
- **GBP:** calls, direction requests, website clicks.
- **Branded vs non-branded split.** Early on, almost all traffic is branded;
  the growth signal is non-branded share rising.

Reassess the whole plan at 3 months against actual Search Console data rather
than against this document's assumptions.

---

## Sources

Demand figures: operator-published booking data (Thrillophilia Jan–Mar 2026,
~1,800 enquiries), ETV Bharat reporting on Northeast circuits, and operator
price listings. **Self-reported and commercially motivated — treat as
directional.**

Schema guidance: schema.org `Trip`/`TouristTrip` definitions and the W3C
public-tourismdata list (Jan 2020), where Google's representative confirmed no
specific features exploit this markup.

Local SEO: Search Engine Journal, Ahrefs and FareHarbor guidance on tour
operator local search. **Largely vendor material; Google's own Business
Profile help pages are the authority on service-area rules.**
