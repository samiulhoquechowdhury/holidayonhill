import { describe, it, expect, beforeEach } from "vitest";
import { eq } from "drizzle-orm";
import { api, makeUser, makeTour, resetTables, db, t } from "../test/helpers";

/**
 * Who can read what, and who can change it.
 *
 * The visibility rule is the one most likely to regress into a leak: an
 * unpublished price or an unfinished description becoming readable by anyone
 * who guesses a slug.
 */
describe("content visibility", () => {
  beforeEach(resetTables);

  it("hides drafts from anonymous callers in lists, search and by slug", async () => {
    await makeTour({ slug: "published-one" });
    const { tour } = await makeTour({ slug: "secret-draft" });
    await db
      .update(t.tours)
      .set({ status: "draft" })
      .where(eq(t.tours.id, tour.id));

    const list = await api().get("/api/v1/tours").expect(200);
    expect(list.body.meta.total).toBe(1);
    expect(list.body.data.map((r: { slug: string }) => r.slug)).toEqual([
      "published-one",
    ]);

    const search = await api().get("/api/v1/tours?q=secret").expect(200);
    expect(search.body.meta.total).toBe(0);

    await api().get("/api/v1/tours/secret-draft").expect(404);
  });

  it("shows drafts to staff", async () => {
    const { tour } = await makeTour({ slug: "a-draft" });
    await db
      .update(t.tours)
      .set({ status: "draft" })
      .where(eq(t.tours.id, tour.id));

    const staff = await makeUser("staff");
    const res = await api()
      .get("/api/v1/tours")
      .set("Cookie", staff.auth)
      .expect(200);
    expect(res.body.meta.total).toBe(1);
  });

  it("ignores ?status=draft for anonymous callers rather than honouring it", async () => {
    const { tour } = await makeTour();
    await db
      .update(t.tours)
      .set({ status: "draft" })
      .where(eq(t.tours.id, tour.id));

    const res = await api().get("/api/v1/tours?status=draft").expect(200);
    expect(res.body.meta.total).toBe(0);
  });

  it("caps limit so one request cannot ask for the whole table", async () => {
    await makeTour();
    const res = await api().get("/api/v1/tours?limit=100000").expect(200);
    expect(res.body.meta.limit).toBe(200);
  });

  it("does not 500 on a slug where a uuid column is compared", async () => {
    /* A bare `eq(id, "the-tawang-run")` makes Postgres raise 22P02. */
    await api().get("/api/v1/tours/not-a-uuid-at-all").expect(404);
  });
});

describe("content writes", () => {
  beforeEach(resetTables);

  const valid = {
    slug: "a-new-tour",
    title: "A new tour",
    strapline: "s",
    region: "assam",
    states: ["assam"],
    types: ["group"],
    nights: 3,
    days: 4,
    fromPrice: 40_000,
    priceBands: [
      { fromPax: 2, perPerson: 40_000 },
      { fromPax: 6, perPerson: 36_000 },
    ],
    intro: "i",
    difficulty: "easy",
    groupSizeMax: 8,
    startsAt: "Guwahati",
    endsAt: "Guwahati",
    heroAlt: "alt",
  };

  it("refuses anonymous writes", async () => {
    await api().post("/api/v1/tours").send(valid).expect(401);
  });

  it("refuses staff writes with a message naming the role needed", async () => {
    const staff = await makeUser("staff");
    const res = await api()
      .post("/api/v1/tours")
      .set("Cookie", staff.auth)
      .send(valid)
      .expect(403);
    expect(res.body.error.message).toMatch(/admin account/i);
  });

  it("creates as draft, never published, for an admin", async () => {
    const admin = await makeUser("admin");
    const res = await api()
      .post("/api/v1/tours")
      .set("Cookie", admin.auth)
      .send(valid)
      .expect(201);
    expect(res.body.data.status).toBe("draft");
  });

  it("rejects a duplicate slug with a readable 409", async () => {
    const admin = await makeUser("admin");
    await api()
      .post("/api/v1/tours")
      .set("Cookie", admin.auth)
      .send(valid)
      .expect(201);
    const res = await api()
      .post("/api/v1/tours")
      .set("Cookie", admin.auth)
      .send(valid)
      .expect(409);
    expect(res.body.error.message).toMatch(/already exists/i);
  });

  it("rejects an unknown field instead of ignoring it", async () => {
    const admin = await makeUser("admin");
    const res = await api()
      .post("/api/v1/tours")
      .set("Cookie", admin.auth)
      .send({ ...valid, from_price: 1 })
      .expect(400);
    expect(JSON.stringify(res.body.error.details)).toMatch(/from_price/);
  });

  it("rejects a slug with spaces", async () => {
    const admin = await makeUser("admin");
    const res = await api()
      .post("/api/v1/tours")
      .set("Cookie", admin.auth)
      .send({ ...valid, slug: "not a slug" })
      .expect(400);
    expect(res.body.error.details.slug).toMatch(/lower-case/i);
  });

  it("will not let a server-owned field be set by the caller", async () => {
    const admin = await makeUser("admin");
    const res = await api()
      .post("/api/v1/tours")
      .set("Cookie", admin.auth)
      .send({ ...valid, id: "11111111-1111-1111-1111-111111111111" })
      .expect(400);
    expect(JSON.stringify(res.body.error.details)).toMatch(/id/);
  });

  /**
   * The gap that was live for a while: `.partial()` on a refined schema drops
   * the refinements, so every cross-field rule was enforced on create and
   * skipped on update — and update is where prices get changed.
   */
  it("enforces cross-field rules on update, not only on create", async () => {
    const admin = await makeUser("admin");
    const created = await api()
      .post("/api/v1/tours")
      .set("Cookie", admin.auth)
      .send(valid)
      .expect(201);
    const id = created.body.data.id;

    /* A bigger party cannot pay more each. */
    const bands = await api()
      .patch(`/api/v1/tours/${id}`)
      .set("Cookie", admin.auth)
      .send({
        priceBands: [
          { fromPax: 2, perPerson: 40_000 },
          { fromPax: 6, perPerson: 55_000 },
        ],
      })
      .expect(400);
    expect(JSON.stringify(bands.body.error.details)).toMatch(
      /cannot pay more/i,
    );

    /* Changing nights alone must not leave the day count wrong. */
    const nights = await api()
      .patch(`/api/v1/tours/${id}`)
      .set("Cookie", admin.auth)
      .send({ nights: 7 })
      .expect(400);
    expect(nights.body.error.details.days).toMatch(/7-night trip runs 8 days/);

    /* And a consistent change still works. */
    await api()
      .patch(`/api/v1/tours/${id}`)
      .set("Cookie", admin.auth)
      .send({ nights: 7, days: 8 })
      .expect(200);
  });

  it("writes an audit entry naming the actor, and none for a no-op", async () => {
    const admin = await makeUser("admin");
    const created = await api()
      .post("/api/v1/tours")
      .set("Cookie", admin.auth)
      .send(valid)
      .expect(201);

    await api()
      .patch(`/api/v1/tours/${created.body.data.id}`)
      .set("Cookie", admin.auth)
      .send({ strapline: "changed" })
      .expect(200);

    /* Same value again — nothing actually changes. */
    await api()
      .patch(`/api/v1/tours/${created.body.data.id}`)
      .set("Cookie", admin.auth)
      .send({ strapline: "changed" })
      .expect(200);

    const entries = await db.select().from(t.auditLog);
    const updates = entries.filter((e) => e.action === "update");
    expect(entries.some((e) => e.action === "create")).toBe(true);
    expect(entries.every((e) => e.actorEmail === admin.email)).toBe(true);
    expect(updates).toHaveLength(1);
  });

  it("publishes, unpublishes and archives", async () => {
    const admin = await makeUser("admin");
    const created = await api()
      .post("/api/v1/tours")
      .set("Cookie", admin.auth)
      .send(valid)
      .expect(201);
    const id = created.body.data.id;

    for (const [action, expected] of [
      ["publish", "published"],
      ["unpublish", "draft"],
      ["archive", "archived"],
    ] as const) {
      const res = await api()
        .post(`/api/v1/tours/${id}/${action}`)
        .set("Cookie", admin.auth)
        .expect(200);
      expect(res.body.data.status).toBe(expected);
    }
  });
});

describe("homestay price and rating rules", () => {
  beforeEach(resetTables);

  const house = {
    slug: "a-house",
    name: "A house",
    strapline: "s",
    state: "assam",
    region: "assam",
    locality: "Guwahati",
    lat: 26.1,
    lng: 91.7,
    intro: "i",
    heroAlt: "alt",
  };

  /**
   * The rule that protects the four real Guwahati houses whose rates we were
   * never given: absent must stay absent and must never become a number.
   */
  it("accepts a house with no rate at all", async () => {
    const admin = await makeUser("admin");
    const res = await api()
      .post("/api/v1/homestays")
      .set("Cookie", admin.auth)
      .send(house)
      .expect(201);
    expect(res.body.data.fromPrice).toBeNull();
    expect(res.body.data.rating).toBeNull();
  });

  it("refuses a rating without a review count", async () => {
    const admin = await makeUser("admin");
    const res = await api()
      .post("/api/v1/homestays")
      .set("Cookie", admin.auth)
      .send({ ...house, rating: 4.8 })
      .expect(400);
    expect(JSON.stringify(res.body.error.details)).toMatch(/reviewCount/);
  });

  it("refuses a rating above five", async () => {
    const admin = await makeUser("admin");
    await api()
      .post("/api/v1/homestays")
      .set("Cookie", admin.auth)
      .send({ ...house, rating: 7, reviewCount: 10 })
      .expect(400);
  });
});

/**
 * The shape the admin builds its forms from.
 *
 * The one that matters most here is tours. Its create schema ends in a
 * `.superRefine`, which wraps the object in a `ZodEffects` that has no
 * `.shape` — and reading that naively is not an error, it is an empty list.
 * So the form rendered with no fields and the largest table in the app
 * silently became uneditable, with nothing failing anywhere. That is what
 * the non-empty assertions below are for.
 */
describe("field descriptions", () => {
  beforeEach(resetTables);

  it("is staff-only", async () => {
    await api().get("/api/v1/cafes/fields").expect(401);

    const traveller = await makeUser("traveller");
    await api()
      .get("/api/v1/cafes/fields")
      .set("Cookie", traveller.auth)
      .expect(403);

    const staff = await makeUser("staff");
    await api()
      .get("/api/v1/cafes/fields")
      .set("Cookie", staff.auth)
      .expect(200);
  });

  it("does not shadow a record whose slug could be 'fields'", async () => {
    const staff = await makeUser("staff");
    await makeTour({ slug: "fields" });

    /* The route is registered first, so it wins — and the record is still
       reachable, because nothing else claims that path. */
    const described = await api()
      .get("/api/v1/tours/fields")
      .set("Cookie", staff.auth)
      .expect(200);
    expect(described.body.data.create).toBeInstanceOf(Array);
  });

  it("describes a refined schema rather than returning nothing", async () => {
    const staff = await makeUser("staff");
    const res = await api()
      .get("/api/v1/tours/fields")
      .set("Cookie", staff.auth)
      .expect(200);

    const { create, update } = res.body.data;
    expect(create.length).toBeGreaterThan(20);
    expect(update.length).toBeGreaterThan(20);

    const byKey = new Map(
      create.map((f: { key: string }) => [f.key, f]),
    ) as Map<string, { kind: string; required: boolean; options?: string[] }>;

    /* One of each kind the form knows how to render. */
    expect(byKey.get("title")!.kind).toBe("text");
    expect(byKey.get("intro")!.kind).toBe("textarea");
    expect(byKey.get("nights")!.kind).toBe("number");
    expect(byKey.get("requiresIlp")!.kind).toBe("boolean");
    expect(byKey.get("difficulty")!.kind).toBe("enum");
    expect(byKey.get("highlights")!.kind).toBe("stringList");
    expect(byKey.get("priceBands")!.kind).toBe("json");

    /* An array of a custom enum is a set of choices, with its members. */
    const states = byKey.get("states")!;
    expect(states.kind).toBe("enumList");
    expect(states.options).toContain("assam");

    /* Never offered: the database owns these. */
    expect(byKey.has("id")).toBe(false);
    expect(byKey.has("createdAt")).toBe(false);
    expect(byKey.has("updatedAt")).toBe(false);
  });

  it("marks what must be filled in, and what may be cleared", async () => {
    const staff = await makeUser("staff");
    const res = await api()
      .get("/api/v1/tours/fields")
      .set("Cookie", staff.auth)
      .expect(200);

    const byKey = new Map(
      res.body.data.create.map((f: { key: string }) => [f.key, f]),
    ) as Map<string, { required: boolean; nullable: boolean }>;

    /* NOT NULL with no default. */
    expect(byKey.get("title")!.required).toBe(true);
    /* NOT NULL but defaulted, so the database fills it. */
    expect(byKey.get("status")!.required).toBe(false);
    /*
     * Nullable on purpose: absent means "no single supplement", which is a
     * different claim from zero.
     */
    expect(byKey.get("singleSupplement")!.nullable).toBe(true);
    expect(byKey.get("title")!.nullable).toBe(false);
  });

  it("omits the key a keyed record is addressed by, on update only", async () => {
    const staff = await makeUser("staff");
    const res = await api()
      .get("/api/v1/routes/fields")
      .set("Cookie", staff.auth)
      .expect(200);

    const creatable = res.body.data.create.map((f: { key: string }) => f.key);
    const updatable = res.body.data.update.map((f: { key: string }) => f.key);

    expect(creatable).toContain("state");
    /* A PATCH that renamed the key would move the row, not edit it. */
    expect(updatable).not.toContain("state");
    expect(updatable).toContain("legs");
  });
});

/**
 * Deleting a record.
 *
 * The interesting case is the one that must *not* happen: a product somebody
 * has booked disappearing, leaving a booking that refers to nothing. The
 * foreign key is what guarantees it; these assert the refusal is also
 * explainable, and that it is a refusal rather than a partial delete.
 */
describe("content delete", () => {
  beforeEach(resetTables);

  it("deletes a record nobody has booked, and its children with it", async () => {
    const admin = await makeUser("admin");
    const { tour, departure } = await makeTour();

    await api()
      .delete(`/api/v1/tours/${tour.id}`)
      .set("Cookie", admin.auth)
      .expect(204);

    await api().get(`/api/v1/tours/${tour.slug}`).expect(404);

    /* The departure's FK is ON DELETE CASCADE, so it goes too. */
    const left = await db
      .select()
      .from(t.departures)
      .where(eq(t.departures.id, departure.id));
    expect(left).toHaveLength(0);
  });

  it("keeps the whole row in the audit log, so a delete is recoverable", async () => {
    const admin = await makeUser("admin");
    const { tour } = await makeTour();

    await api()
      .delete(`/api/v1/tours/${tour.id}`)
      .set("Cookie", admin.auth)
      .expect(204);

    const [entry] = await db
      .select()
      .from(t.auditLog)
      .where(eq(t.auditLog.entityId, tour.id));

    expect(entry?.action).toBe("delete");
    expect(entry?.entityLabel).toBe(tour.title);
    expect((entry?.before as { slug?: string })?.slug).toBe(tour.slug);
  });

  it("refuses to delete a booked tour, says how many bookings, and changes nothing", async () => {
    const admin = await makeUser("admin");
    const traveller = await makeUser("traveller");
    const { tour, departure } = await makeTour({ seats: 10 });

    await api()
      .post("/api/v1/bookings")
      .set("Cookie", traveller.auth)
      .send({
        kind: "tour",
        productId: tour.id,
        departureId: departure.id,
        startDate: "2027-06-01",
        endDate: "2027-06-05",
        travellers: 2,
        total: 80_000,
        leadName: "Test Traveller",
        leadEmail: "t@test.invalid",
        leadPhone: "+919000000000",
      })
      .expect(201);

    const res = await api()
      .delete(`/api/v1/tours/${tour.id}`)
      .set("Cookie", admin.auth)
      .expect(409);

    /*
     * The count and the word "archive" are both asserted: without the count
     * the operator cannot tell a stale reference from a live sale, and
     * without the alternative they have nothing to do next.
     */
    expect(res.body.error.message).toContain("1 booking refers");
    expect(res.body.error.message).toContain("Archive");

    /*
     * And no `details`. This is asserted because it was the bug: `details`
     * is a field-name-to-problem map everywhere else, so a `{bookings: "1"}`
     * put here was read by the admin client as a field error and displayed
     * as "1" in place of the whole sentence above.
     */
    expect(res.body.error.details).toBeUndefined();

    /* Still there, and still readable on the site. */
    await api().get(`/api/v1/tours/${tour.slug}`).expect(200);
  });

  it("lets staff read but not delete", async () => {
    const staff = await makeUser("staff");
    const { tour } = await makeTour();

    await api()
      .delete(`/api/v1/tours/${tour.id}`)
      .set("Cookie", staff.auth)
      .expect(403);

    await api().delete(`/api/v1/tours/${tour.id}`).expect(401);
    await api().get(`/api/v1/tours/${tour.slug}`).expect(200);
  });
});

/**
 * Dining is the one content type whose price may legitimately be absent.
 *
 * Null means "not settled yet" and the card then shows nothing. Zero does
 * not mean that — it means a free dinner — so the two must not collapse into
 * each other, which is what `z.coerce.number()` on an empty box would do.
 */
describe("dining experiences", () => {
  beforeEach(resetTables);

  const make = (over: Record<string, unknown> = {}) => ({
    slug: "test-evening",
    kind: "The long table",
    name: "A test evening",
    blurb: "One line.",
    location: "Jorhat, Assam",
    ...over,
  });

  it("accepts an evening with no price and reports it as null", async () => {
    const admin = await makeUser("admin");
    const res = await api()
      .post("/api/v1/dining")
      .set("Cookie", admin.auth)
      .send(make())
      .expect(201);

    expect(res.body.data.fromPrice).toBeNull();
  });

  it("takes a real price, and refuses zero or negative", async () => {
    const admin = await makeUser("admin");

    const ok = await api()
      .post("/api/v1/dining")
      .set("Cookie", admin.auth)
      .send(make({ fromPrice: 4200 }))
      .expect(201);
    expect(ok.body.data.fromPrice).toBe(4200);

    for (const bad of [0, -1]) {
      const res = await api()
        .post("/api/v1/dining")
        .set("Cookie", admin.auth)
        .send(make({ slug: `bad-${bad}`, fromPrice: bad }))
        .expect(400);
      expect(res.body.error.details.fromPrice).toBeTruthy();
    }
  });

  it("clears a price back to null, so a mistake is undoable", async () => {
    const admin = await makeUser("admin");
    const created = await api()
      .post("/api/v1/dining")
      .set("Cookie", admin.auth)
      .send(make({ fromPrice: 4200 }))
      .expect(201);

    const res = await api()
      .patch(`/api/v1/dining/${created.body.data.id}`)
      .set("Cookie", admin.auth)
      .send({ fromPrice: null })
      .expect(200);

    expect(res.body.data.fromPrice).toBeNull();
  });

  it("hides a draft evening from the public list", async () => {
    const admin = await makeUser("admin");
    await api()
      .post("/api/v1/dining")
      .set("Cookie", admin.auth)
      .send(make({ status: "draft" }))
      .expect(201);

    const list = await api().get("/api/v1/dining").expect(200);
    expect(list.body.meta.total).toBe(0);
  });
});

/**
 * Campsites.
 *
 * The three nullable columns are the point. Each means "we have not been
 * told" and each must survive a round trip as null rather than becoming a
 * zero — a campsite that takes 0 tents or costs ₹0 is a different and false
 * claim. They also default to draft, unlike every other content table.
 */
describe("campsites", () => {
  beforeEach(resetTables);

  const make = (over: Record<string, unknown> = {}) => ({
    slug: "test-ground",
    name: "A test ground",
    strapline: "Flat, and imaginary.",
    state: "nagaland",
    locality: "Nowhere",
    ground: "Meadow",
    ...over,
  });

  it("defaults to draft, so a new site is not public by accident", async () => {
    const admin = await makeUser("admin");
    const res = await api()
      .post("/api/v1/campsites")
      .set("Cookie", admin.auth)
      .send(make())
      .expect(201);

    expect(res.body.data.status).toBe("draft");
    const list = await api().get("/api/v1/campsites").expect(200);
    expect(list.body.meta.total).toBe(0);
  });

  it("keeps price, tents and altitude null rather than zero", async () => {
    const admin = await makeUser("admin");
    const res = await api()
      .post("/api/v1/campsites")
      .set("Cookie", admin.auth)
      .send(make())
      .expect(201);

    expect(res.body.data.fromPrice).toBeNull();
    expect(res.body.data.maxTents).toBeNull();
    expect(res.body.data.altitude).toBeNull();
    /* Empty lists, not null — the page maps over them. */
    expect(res.body.data.facilities).toEqual([]);
    expect(res.body.data.bring).toEqual([]);
  });

  it("refuses a zero price or a site that takes no tents", async () => {
    const admin = await makeUser("admin");
    for (const body of [{ fromPrice: 0 }, { maxTents: 0 }]) {
      const res = await api()
        .post("/api/v1/campsites")
        .set("Cookie", admin.auth)
        .send(make({ slug: `bad-${Object.keys(body)[0]}`, ...body }))
        .expect(400);
      expect(res.body.error.details[Object.keys(body)[0]!]).toBeTruthy();
    }
  });

  it("refuses a state that is not one of the eight", async () => {
    const admin = await makeUser("admin");
    await api()
      .post("/api/v1/campsites")
      .set("Cookie", admin.auth)
      .send(make({ state: "rajasthan" }))
      .expect(400);
  });

  it("shows a published site to everyone and filters by state", async () => {
    const admin = await makeUser("admin");
    await api()
      .post("/api/v1/campsites")
      .set("Cookie", admin.auth)
      .send(make({ status: "published" }))
      .expect(201);
    await api()
      .post("/api/v1/campsites")
      .set("Cookie", admin.auth)
      .send(make({ slug: "other", state: "sikkim", status: "published" }))
      .expect(201);

    const all = await api().get("/api/v1/campsites").expect(200);
    expect(all.body.meta.total).toBe(2);

    const one = await api().get("/api/v1/campsites?state=sikkim").expect(200);
    expect(one.body.data.map((r: { slug: string }) => r.slug)).toEqual([
      "other",
    ]);
  });
});

/**
 * Looking a record up by uuid when the table also has a slug.
 *
 * `findOne` tries the id column and the slug column. Both comparisons are
 * typed, so handing either one a value of the wrong shape makes Postgres
 * raise 22P02 and the request 500s. The slug guard was already there; the
 * uuid guard was not, and `destinations.slug` is the `state_slug` *enum*,
 * so every `GET /destinations/<uuid>` failed — which is exactly the URL the
 * admin edit screen links to.
 */
describe("lookup by uuid on a table with an enum slug", () => {
  beforeEach(resetTables);

  it("finds a destination by its uuid, not only by its slug", async () => {
    const [destination] = await db
      .insert(t.destinations)
      .values({
        slug: "meghalaya",
        name: "Meghalaya",
        tagline: "The abode of clouds",
        intro: "Living root bridges and a great deal of rain.",
        region: "central",
        tint: "moss",
        gateway: "Shillong",
        heroAlt: "Cloud over a limestone valley",
      })
      .returning();
    if (!destination) throw new Error("destination insert returned no row");

    const bySlug = await api()
      .get("/api/v1/destinations/meghalaya")
      .expect(200);
    expect(bySlug.body.data.slug).toBe("meghalaya");

    const byId = await api()
      .get(`/api/v1/destinations/${destination.id}`)
      .expect(200);
    expect(byId.body.data.slug).toBe("meghalaya");
  });

  it("still 404s an unknown uuid rather than erroring", async () => {
    await api()
      .get("/api/v1/destinations/8682883a-c432-4e6f-bec4-dd1d988b5f2a")
      .expect(404);
  });

  it("404s a slug that is not one of the enum's values", async () => {
    // `enum_in` rejects anything outside the eight states, so this 500ed
    // too: an ordinary wrong guess, or a crawler, could error the API.
    await api().get("/api/v1/destinations/not-a-real-state").expect(404);
    await api().get("/api/v1/destinations/../../etc").expect(404);
  });
});
