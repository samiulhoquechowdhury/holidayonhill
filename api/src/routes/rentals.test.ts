import { describe, it, expect, beforeEach } from "vitest";
import { eq } from "drizzle-orm";
import {
  api,
  makeUser,
  makeRentalBike,
  resetTables,
  db,
  t,
} from "../test/helpers";
import { chargedDays, quote } from "./rentals";

/**
 * BeepDrive rentals.
 *
 * The two things worth testing hardest are the ones that cost real money if
 * they are wrong: whether two hires of the same machine can overlap, and what
 * a window is quoted at. Everything else is a filter.
 */
describe("rental quotes", () => {
  /* Pure functions, so no database and no app. */

  it("charges a whole day for any part of one", () => {
    const start = new Date("2027-03-05T09:00:00.000Z");
    expect(chargedDays(start, new Date("2027-03-05T15:00:00.000Z"))).toBe(1);
    expect(chargedDays(start, new Date("2027-03-06T09:00:00.000Z"))).toBe(1);
    /* 25 hours is two days: the second day cannot be sold to anybody else. */
    expect(chargedDays(start, new Date("2027-03-06T10:00:00.000Z"))).toBe(2);
    expect(chargedDays(start, new Date("2027-03-12T09:00:00.000Z"))).toBe(7);
  });

  const bike = {
    pricePerDay: 1000,
    pricePerWeek: 6000,
    pricePerMonth: 20000,
  };

  it("uses the day rate below a week", () => {
    expect(quote(bike, 3)).toBe(3000);
    expect(quote(bike, 6)).toBe(6000);
  });

  it("applies the weekly rate in whole blocks, with the rest by the day", () => {
    expect(quote(bike, 7)).toBe(6000);
    expect(quote(bike, 9)).toBe(6000 + 2000);
    expect(quote(bike, 14)).toBe(12000);
  });

  it("combines a month, a week and a day", () => {
    /*
     * 38 days. Checking the monthly and weekly rates separately against the
     * day rate can never put them together, and quoted a month plus eight
     * days at ₹28,000.
     */
    expect(quote(bike, 38)).toBe(20000 + 6000 + 1000);
  });

  it("never charges more for less time", () => {
    /*
     * The pricing that caught this: four weeks and a day came to ₹25,000
     * while a whole month came to ₹20,000, so a 25-day hire cost more than a
     * 30-day one and the customer's move was to book five days they did not
     * want.
     */
    expect(quote(bike, 25)).toBe(20000);
    expect(quote(bike, 30)).toBe(20000);

    let previous = 0;
    for (let days = 1; days <= 90; days += 1) {
      const now = quote(bike, days);
      expect(now, `${days} days`).toBeGreaterThanOrEqual(previous);
      previous = now;
    }
  });

  it("ignores a weekly rate that is dearer than the days it covers", () => {
    /*
     * The guard against a mis-entered rate: a week priced above seven day
     * rates must not become the quote just because it is the more specific
     * rule.
     */
    const badlyPriced = {
      pricePerDay: 1000,
      pricePerWeek: 9000,
      pricePerMonth: null,
    };
    expect(quote(badlyPriced, 7)).toBe(7000);
    expect(quote(badlyPriced, 14)).toBe(14000);
  });

  it("uses a cheap weekly rate even for a hire shorter than a week", () => {
    /*
     * If five days by the day costs more than a week does, the customer pays
     * the week — which is what any human at a counter would do, and the
     * alternative is quoting ₹5,000 for something advertised at ₹3,000.
     */
    const cheapWeek = {
      pricePerDay: 1000,
      pricePerWeek: 3000,
      pricePerMonth: null,
    };
    expect(quote(cheapWeek, 5)).toBe(3000);
  });

  it("ignores a weekly or monthly rate that is not set", () => {
    const dayOnly = {
      pricePerDay: 1000,
      pricePerWeek: null,
      pricePerMonth: null,
    };
    expect(quote(dayOnly, 30)).toBe(30000);
  });
});

describe("rentals", () => {
  beforeEach(resetTables);

  const window = {
    startsAt: "2027-03-05T09:00:00.000Z",
    endsAt: "2027-03-08T09:00:00.000Z",
  };

  const rider = {
    pickupLocation: "Hatigaon, Guwahati",
    riderName: "Asha Rao",
    riderEmail: "asha@test.invalid",
    riderPhone: "+919000000001",
  };

  it("takes a booking from somebody with no account", async () => {
    const bike = await makeRentalBike({ slug: "classic-350" });

    const res = await api()
      .post("/api/v1/rentals")
      .send({ bikeSlug: bike.slug, ...window, ...rider })
      .expect(201);

    expect(res.body.data.reference).toMatch(/^BD-[A-HJ-NP-Z2-9]{6}$/);
    expect(res.body.data.days).toBe(3);
    expect(res.body.data.total).toBe(4200);
    expect(res.body.data.deposit).toBe(3000);
    expect(res.body.data.status).toBe("pending-payment");
    /* No account was used, so nothing is attributed to one. */
    expect(res.body.data.userId).toBeNull();
  });

  it("refuses a bike that is not published", async () => {
    const bike = await makeRentalBike({ slug: "draft-bike" });
    await db
      .update(t.rentalBikes)
      .set({ status: "draft" })
      .where(eq(t.rentalBikes.id, bike.id));

    /*
     * A draft is a bike the office is still describing. It must not be
     * bookable from a guessed URL, and the answer is a 404 rather than a 403
     * so that an unpublished model is not confirmed to exist.
     */
    await api()
      .post("/api/v1/rentals")
      .send({ bikeSlug: bike.slug, ...window, ...rider })
      .expect(404);
  });

  it("refuses a bike that does not exist at all", async () => {
    await api()
      .post("/api/v1/rentals")
      .send({ bikeSlug: "no-such-bike", ...window, ...rider })
      .expect(404);
  });

  it("refuses a return before the pickup", async () => {
    const bike = await makeRentalBike();

    const res = await api()
      .post("/api/v1/rentals")
      .send({
        bikeSlug: bike.slug,
        startsAt: "2027-03-08T09:00:00.000Z",
        endsAt: "2027-03-05T09:00:00.000Z",
        ...rider,
      })
      .expect(400);

    expect(res.body.error.details.endsAt).toMatch(/after the pickup/);
  });

  it("refuses a hire shorter than four hours", async () => {
    const bike = await makeRentalBike();

    const res = await api()
      .post("/api/v1/rentals")
      .send({
        bikeSlug: bike.slug,
        startsAt: "2027-03-05T09:00:00.000Z",
        endsAt: "2027-03-05T11:00:00.000Z",
        ...rider,
      })
      .expect(400);

    expect(res.body.error.details.endsAt).toMatch(/four hours/);
  });

  describe("availability", () => {
    it("refuses a second hire of the only unit in the same window", async () => {
      const bike = await makeRentalBike({ unitsTotal: 1 });

      await api()
        .post("/api/v1/rentals")
        .send({ bikeSlug: bike.slug, ...window, ...rider })
        .expect(201);

      const res = await api()
        .post("/api/v1/rentals")
        .send({
          bikeSlug: bike.slug,
          startsAt: "2027-03-06T09:00:00.000Z",
          endsAt: "2027-03-07T09:00:00.000Z",
          ...rider,
          riderName: "Somebody Else",
        })
        .expect(409);

      expect(res.body.error.message).toMatch(/already booked/);
    });

    it("allows a second hire when there are two of them", async () => {
      const bike = await makeRentalBike({ unitsTotal: 2 });

      await api()
        .post("/api/v1/rentals")
        .send({ bikeSlug: bike.slug, ...window, ...rider })
        .expect(201);

      await api()
        .post("/api/v1/rentals")
        .send({ bikeSlug: bike.slug, ...window, ...rider })
        .expect(201);

      /* The third is one too many. */
      await api()
        .post("/api/v1/rentals")
        .send({ bikeSlug: bike.slug, ...window, ...rider })
        .expect(409);
    });

    it("lets a bike go out again the moment it comes back", async () => {
      const bike = await makeRentalBike({ unitsTotal: 1 });

      await api()
        .post("/api/v1/rentals")
        .send({ bikeSlug: bike.slug, ...window, ...rider })
        .expect(201);

      /*
       * Starts exactly when the first ends. Treating a shared boundary as an
       * overlap would lose a hire every time somebody books the following
       * morning, which is the common case.
       */
      await api()
        .post("/api/v1/rentals")
        .send({
          bikeSlug: bike.slug,
          startsAt: window.endsAt,
          endsAt: "2027-03-10T09:00:00.000Z",
          ...rider,
        })
        .expect(201);
    });

    it("frees the bike again when a rental is cancelled", async () => {
      const bike = await makeRentalBike({ unitsTotal: 1 });
      const staff = await makeUser("staff");

      const first = await api()
        .post("/api/v1/rentals")
        .send({ bikeSlug: bike.slug, ...window, ...rider })
        .expect(201);

      await api()
        .patch(`/api/v1/rentals/${first.body.data.reference}`)
        .set("Cookie", staff.auth)
        .send({ status: "cancelled" })
        .expect(200);

      await api()
        .post("/api/v1/rentals")
        .send({ bikeSlug: bike.slug, ...window, ...rider })
        .expect(201);
    });

    it("reports what is free for a window without anybody signing in", async () => {
      const bike = await makeRentalBike({ unitsTotal: 3, pricePerDay: 1400 });

      await api()
        .post("/api/v1/rentals")
        .send({ bikeSlug: bike.slug, ...window, ...rider })
        .expect(201);

      const res = await api()
        .get(
          `/api/v1/rentals/availability?startsAt=${encodeURIComponent(
            window.startsAt,
          )}&endsAt=${encodeURIComponent(window.endsAt)}`,
        )
        .expect(200);

      const entry = res.body.data.find(
        (row: { slug: string }) => row.slug === bike.slug,
      );
      expect(entry.unitsTotal).toBe(3);
      expect(entry.unitsAvailable).toBe(2);
      expect(entry.days).toBe(3);
      expect(entry.total).toBe(4200);
    });

    it("does not count a rental outside the window", async () => {
      const bike = await makeRentalBike({ unitsTotal: 1 });

      await api()
        .post("/api/v1/rentals")
        .send({ bikeSlug: bike.slug, ...window, ...rider })
        .expect(201);

      const res = await api()
        .get(
          "/api/v1/rentals/availability" +
            "?startsAt=2027-04-01T09%3A00%3A00.000Z&endsAt=2027-04-03T09%3A00%3A00.000Z",
        )
        .expect(200);

      expect(res.body.data[0].unitsAvailable).toBe(1);
    });
  });

  describe("the fleet", () => {
    const bikeBody = {
      slug: "test-bike",
      name: "Test Bike 350",
      strapline: "For the tests.",
      category: "cruiser",
      engineCc: 349,
      pricePerDay: 1400,
      deposit: 5000,
      heroAlt: "A bike",
    };

    it("refuses a petrol bike with no engine size", async () => {
      const admin = await makeUser("admin");

      const res = await api()
        .post("/api/v1/rental-bikes")
        .set("Cookie", admin.auth)
        .send({ ...bikeBody, fuel: "petrol", engineCc: null })
        .expect(400);

      /*
       * The database states this as an equivalence — electric means no
       * displacement, petrol means there is one — so neither half can be
       * satisfied by accident. Seeding the fleet is what found it: an Ola S1
       * Pro has no cc, and writing 0 reads as a real measurement of nothing.
       */
      expect(JSON.stringify(res.body.error)).toMatch(/engine/i);
    });

    it("refuses an electric with an engine size", async () => {
      const admin = await makeUser("admin");

      await api()
        .post("/api/v1/rental-bikes")
        .set("Cookie", admin.auth)
        .send({
          ...bikeBody,
          slug: "electric-with-cc",
          fuel: "electric",
          engineCc: 110,
        })
        .expect(400);
    });

    it("accepts an electric with no engine size", async () => {
      const admin = await makeUser("admin");

      await api()
        .post("/api/v1/rental-bikes")
        .set("Cookie", admin.auth)
        .send({
          ...bikeBody,
          slug: "proper-electric",
          category: "electric",
          fuel: "electric",
          engineCc: null,
          transmission: "automatic",
        })
        .expect(201);
    });

    it("refuses a kilometre allowance with no excess charge", async () => {
      const admin = await makeUser("admin");

      const res = await api()
        .post("/api/v1/rental-bikes")
        .set("Cookie", admin.auth)
        .send({
          ...bikeBody,
          slug: "half-a-km-rule",
          fuel: "petrol",
          kmPerDayIncluded: 150,
        })
        .expect(400);

      expect(res.body.error.details.excessKmCharge).toMatch(/or neither/);
    });

    it("treats both kilometre fields empty as unlimited", async () => {
      const admin = await makeUser("admin");

      const res = await api()
        .post("/api/v1/rental-bikes")
        .set("Cookie", admin.auth)
        .send({ ...bikeBody, slug: "unlimited-km", fuel: "petrol" })
        .expect(201);

      expect(res.body.data.kmPerDayIncluded).toBeNull();
      expect(res.body.data.excessKmCharge).toBeNull();
    });

    it("will not delete a bike that has rentals against it", async () => {
      const bike = await makeRentalBike();
      const admin = await makeUser("admin");

      await api()
        .post("/api/v1/rentals")
        .send({ bikeSlug: bike.slug, ...window, ...rider })
        .expect(201);

      const res = await api()
        .delete(`/api/v1/rental-bikes/${bike.id}`)
        .set("Cookie", admin.auth)
        .expect(409);

      expect(res.body.error.message).toMatch(/rental/);
    });
  });

  describe("the office list", () => {
    it("is refused to somebody who is not staff", async () => {
      await api().get("/api/v1/rentals").expect(401);

      const traveller = await makeUser("traveller");
      await api()
        .get("/api/v1/rentals")
        .set("Cookie", traveller.auth)
        .expect(403);
    });

    it("totals the hire and the deposits, excluding cancellations", async () => {
      const bike = await makeRentalBike({ unitsTotal: 5, pricePerDay: 1000 });
      const staff = await makeUser("staff");

      const first = await api()
        .post("/api/v1/rentals")
        .send({ bikeSlug: bike.slug, ...window, ...rider })
        .expect(201);
      await api()
        .post("/api/v1/rentals")
        .send({ bikeSlug: bike.slug, ...window, ...rider })
        .expect(201);

      await api()
        .patch(`/api/v1/rentals/${first.body.data.reference}`)
        .set("Cookie", staff.auth)
        .send({ status: "cancelled" })
        .expect(200);

      const res = await api()
        .get("/api/v1/rentals")
        .set("Cookie", staff.auth)
        .expect(200);

      expect(res.body.meta.total).toBe(2);
      /* Two hires of ₹3,000, one cancelled: ₹3,000 of real value. */
      expect(res.body.meta.valueBooked).toBe(3000);
      expect(res.body.meta.deposits).toBe(3000);
    });

    it("filters by status, several at once", async () => {
      const bike = await makeRentalBike({ unitsTotal: 5 });
      const staff = await makeUser("staff");

      const a = await api()
        .post("/api/v1/rentals")
        .send({ bikeSlug: bike.slug, ...window, ...rider })
        .expect(201);
      await api()
        .post("/api/v1/rentals")
        .send({ bikeSlug: bike.slug, ...window, ...rider })
        .expect(201);

      await api()
        .patch(`/api/v1/rentals/${a.body.data.reference}`)
        .set("Cookie", staff.auth)
        .send({ status: "out" })
        .expect(200);

      const res = await api()
        .get("/api/v1/rentals?status=out,returned")
        .set("Cookie", staff.auth)
        .expect(200);

      expect(res.body.meta.total).toBe(1);
      expect(res.body.data[0].reference).toBe(a.body.data.reference);
    });

    it("does not 500 on a status that is not a real one", async () => {
      const staff = await makeUser("staff");

      /*
       * `eq` on an enum column makes Postgres parse the value first, so a
       * bogus status would be a 22P02 and a 500. Compared as text, it is
       * simply a list with nothing in it.
       */
      const res = await api()
        .get("/api/v1/rentals?status=not-a-status")
        .set("Cookie", staff.auth)
        .expect(200);

      expect(res.body.meta.total).toBe(0);
    });

    it("searches the reference, the rider and the bike", async () => {
      const bike = await makeRentalBike({ unitsTotal: 2 });
      const staff = await makeUser("staff");

      const made = await api()
        .post("/api/v1/rentals")
        .send({ bikeSlug: bike.slug, ...window, ...rider })
        .expect(201);

      for (const term of [
        made.body.data.reference,
        "asha",
        "9000000001",
        "Classic",
      ]) {
        const res = await api()
          .get(`/api/v1/rentals?q=${encodeURIComponent(term)}`)
          .set("Cookie", staff.auth)
          .expect(200);
        expect(res.body.meta.total, `searching ${term}`).toBe(1);
      }
    });

    it("refuses a date range that ends before it starts", async () => {
      const staff = await makeUser("staff");

      const res = await api()
        .get("/api/v1/rentals?from=2027-05-01&to=2027-01-01")
        .set("Cookie", staff.auth)
        .expect(400);

      expect(res.body.error.details.to).toMatch(/before its start/);
    });
  });

  describe("working a rental", () => {
    it("stamps the collection when it goes out, and the return when it is back", async () => {
      const bike = await makeRentalBike();
      const staff = await makeUser("staff");

      const made = await api()
        .post("/api/v1/rentals")
        .send({ bikeSlug: bike.slug, ...window, ...rider })
        .expect(201);
      const ref = made.body.data.reference;

      expect(made.body.data.collectedAt).toBeNull();

      const out = await api()
        .patch(`/api/v1/rentals/${ref}`)
        .set("Cookie", staff.auth)
        .send({ status: "out" })
        .expect(200);
      expect(out.body.data.collectedAt).not.toBeNull();
      expect(out.body.data.returnedAt).toBeNull();

      const back = await api()
        .patch(`/api/v1/rentals/${ref}`)
        .set("Cookie", staff.auth)
        .send({ status: "returned" })
        .expect(200);
      expect(back.body.data.returnedAt).not.toBeNull();
    });

    it("refuses a payment larger than the hire plus the deposit", async () => {
      const bike = await makeRentalBike({ pricePerDay: 1000, deposit: 3000 });
      const staff = await makeUser("staff");

      const made = await api()
        .post("/api/v1/rentals")
        .send({ bikeSlug: bike.slug, ...window, ...rider })
        .expect(201);

      /* ₹3,000 of hire plus ₹3,000 of deposit is the ceiling. */
      await api()
        .patch(`/api/v1/rentals/${made.body.data.reference}`)
        .set("Cookie", staff.auth)
        .send({ amountPaid: 6000 })
        .expect(200);

      const res = await api()
        .patch(`/api/v1/rentals/${made.body.data.reference}`)
        .set("Cookie", staff.auth)
        .send({ amountPaid: 6001 })
        .expect(400);

      expect(res.body.error.message).toMatch(/deposit together/);
    });

    it("records each kind of change under its own action in the audit log", async () => {
      const bike = await makeRentalBike();
      const staff = await makeUser("staff");

      const made = await api()
        .post("/api/v1/rentals")
        .send({ bikeSlug: bike.slug, ...window, ...rider })
        .expect(201);
      const ref = made.body.data.reference;

      await api()
        .patch(`/api/v1/rentals/${ref}`)
        .set("Cookie", staff.auth)
        .send({ status: "confirmed" })
        .expect(200);
      await api()
        .patch(`/api/v1/rentals/${ref}`)
        .set("Cookie", staff.auth)
        .send({ amountPaid: 500 })
        .expect(200);

      const entries = await db.select().from(t.auditLog);
      const actions = entries
        .filter((e) => e.entity === "rentals")
        .map((e) => e.action)
        .sort();

      expect(actions).toEqual(["create", "payment", "status"]);
    });
  });
});
