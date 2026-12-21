import { describe, it, expect, beforeEach } from "vitest";
import { api, makeUser, resetTables, db, t } from "../test/helpers";

/**
 * Reading the audit log.
 *
 * The filters matter more here than on most lists: this is the screen
 * somebody opens to answer "who changed that price" or "whose sign-in kept
 * failing last night", and a filter that quietly matches the wrong rows gives
 * a confident wrong answer to a question about a colleague. So each one is
 * checked against entries chosen to fall either side of it.
 */
describe("the audit log", () => {
  beforeEach(resetTables);

  /** Entries spread across actions, entities and days. */
  async function seed(actorId: string) {
    const day = (ago: number) => new Date(Date.now() - ago * 86_400_000);

    await db.insert(t.auditLog).values([
      {
        actorUserId: actorId,
        actorEmail: "asha@office.test",
        action: "login",
        entity: "users",
        entityLabel: "asha@office.test",
        ipAddress: "203.0.113.4",
        createdAt: day(0),
      },
      {
        actorUserId: null,
        actorEmail: "nobody@nowhere.test",
        action: "login-failed",
        entity: "users",
        entityLabel: "nobody@nowhere.test",
        ipAddress: "198.51.100.9",
        createdAt: day(1),
      },
      {
        actorUserId: actorId,
        actorEmail: "asha@office.test",
        action: "update",
        entity: "tours",
        entityLabel: "Kaziranga and the Brahmaputra",
        before: { fromPrice: 80000 },
        after: { fromPrice: 85000 },
        createdAt: day(2),
      },
      {
        actorUserId: actorId,
        actorEmail: "bikram@office.test",
        action: "delete",
        entity: "homestays",
        entityLabel: "Weekend Villa",
        createdAt: day(30),
      },
    ]);
  }

  const dayStamp = (ago: number) =>
    new Date(Date.now() - ago * 86_400_000).toISOString().slice(0, 10);

  it("is refused to somebody who is not signed in", async () => {
    await api().get("/api/v1/audit").expect(401);
  });

  it("is refused to staff, because the log is a record of them", async () => {
    const staff = await makeUser("staff");
    await api().get("/api/v1/audit").set("Cookie", staff.auth).expect(403);
  });

  it("lists newest first for an administrator", async () => {
    const admin = await makeUser("admin");
    await seed(admin.id);

    const res = await api()
      .get("/api/v1/audit")
      .set("Cookie", admin.auth)
      .expect(200);

    expect(res.body.data).toHaveLength(4);
    expect(res.body.data.map((r: { action: string }) => r.action)).toEqual([
      "login",
      "login-failed",
      "update",
      "delete",
    ]);
    expect(res.body.meta.total).toBe(4);
  });

  it("reports which actions are present, for the filter buttons", async () => {
    const admin = await makeUser("admin");
    await seed(admin.id);

    const res = await api()
      .get("/api/v1/audit")
      .set("Cookie", admin.auth)
      .expect(200);

    const actions = Object.fromEntries(
      res.body.meta.actions.map((a: { action: string; n: number }) => [
        a.action,
        a.n,
      ]),
    );
    expect(actions).toEqual({
      login: 1,
      "login-failed": 1,
      update: 1,
      delete: 1,
    });
  });

  it("filters to the sign-in entries, both outcomes at once", async () => {
    const admin = await makeUser("admin");
    await seed(admin.id);

    const res = await api()
      .get("/api/v1/audit?action=login,login-failed")
      .set("Cookie", admin.auth)
      .expect(200);

    expect(res.body.meta.total).toBe(2);
    expect(
      res.body.data.every((r: { entity: string }) => r.entity === "users"),
    ).toBe(true);
  });

  it("keeps a failed sign-in for an address with no account", async () => {
    const admin = await makeUser("admin");
    await seed(admin.id);

    const res = await api()
      .get("/api/v1/audit?action=login-failed")
      .set("Cookie", admin.auth)
      .expect(200);

    expect(res.body.data).toHaveLength(1);
    /* The point of the entry: no actor, but the address attempted is there. */
    expect(res.body.data[0].actorUserId).toBeNull();
    expect(res.body.data[0].actorEmail).toBe("nobody@nowhere.test");
    expect(res.body.data[0].ipAddress).toBe("198.51.100.9");
  });

  it("filters by the table acted on", async () => {
    const admin = await makeUser("admin");
    await seed(admin.id);

    const res = await api()
      .get("/api/v1/audit?entity=tours")
      .set("Cookie", admin.auth)
      .expect(200);

    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].entityLabel).toBe("Kaziranga and the Brahmaputra");
    expect(res.body.data[0].before).toEqual({ fromPrice: 80000 });
    expect(res.body.data[0].after).toEqual({ fromPrice: 85000 });
  });

  it("searches the actor and the thing acted on", async () => {
    const admin = await makeUser("admin");
    await seed(admin.id);

    const byActor = await api()
      .get("/api/v1/audit?q=bikram")
      .set("Cookie", admin.auth)
      .expect(200);
    expect(byActor.body.meta.total).toBe(1);
    expect(byActor.body.data[0].action).toBe("delete");

    const byThing = await api()
      .get("/api/v1/audit?q=Kaziranga")
      .set("Cookie", admin.auth)
      .expect(200);
    expect(byThing.body.meta.total).toBe(1);
    expect(byThing.body.data[0].entity).toBe("tours");
  });

  it("includes both ends of a date range", async () => {
    const admin = await makeUser("admin");
    await seed(admin.id);

    const res = await api()
      .get(`/api/v1/audit?from=${dayStamp(2)}&to=${dayStamp(1)}`)
      .set("Cookie", admin.auth)
      .expect(200);

    /*
     * The entry two days ago is the `from` bound and the one a day ago is the
     * `to` bound. Both must be in: an end bound compared against the date
     * itself rather than the following midnight would drop everything that
     * happened after midnight on the last day, which is all of it.
     */
    expect(res.body.meta.total).toBe(2);
    expect(res.body.data.map((r: { action: string }) => r.action)).toEqual([
      "login-failed",
      "update",
    ]);
  });

  it("accepts the pagination the admin page actually sends", async () => {
    const admin = await makeUser("admin");
    await seed(admin.id);

    /*
     * The query schema is `.strict()`, so a parameter it does not declare is
     * a 400 — and `limit` is read off the request by `pagination()` rather
     * than out of the parsed object, so it was easy to leave undeclared. The
     * tests all passed while the real screen showed "some of the values sent
     * were not valid", because no test had sent one.
     */
    const res = await api()
      .get("/api/v1/audit?limit=2&offset=1")
      .set("Cookie", admin.auth)
      .expect(200);

    expect(res.body.data).toHaveLength(2);
    expect(res.body.meta.limit).toBe(2);
    expect(res.body.meta.offset).toBe(1);
    /* The count is of everything matching, not of the page. */
    expect(res.body.meta.total).toBe(4);
    expect(res.body.data.map((r: { action: string }) => r.action)).toEqual([
      "login-failed",
      "update",
    ]);
  });

  it("refuses a parameter it does not know", async () => {
    const admin = await makeUser("admin");

    await api()
      .get("/api/v1/audit?actor=somebody")
      .set("Cookie", admin.auth)
      .expect(400);
  });

  it("refuses a range that ends before it starts", async () => {
    const admin = await makeUser("admin");

    const res = await api()
      .get("/api/v1/audit?from=2027-05-01&to=2027-01-01")
      .set("Cookie", admin.auth)
      .expect(400);

    expect(res.body.error.details.to).toMatch(/before its start/);
  });

  it("cannot be written to", async () => {
    const admin = await makeUser("admin");
    await seed(admin.id);

    await api()
      .post("/api/v1/audit")
      .set("Cookie", admin.auth)
      .send({ action: "invented" })
      .expect(404);

    const res = await api()
      .get("/api/v1/audit")
      .set("Cookie", admin.auth)
      .expect(200);
    expect(res.body.meta.total).toBe(4);
  });
});
