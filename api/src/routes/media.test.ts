import { describe, it, expect, beforeEach, afterAll } from "vitest";
import { rm, mkdtemp, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import sharp from "sharp";
import { eq } from "drizzle-orm";
import { api, makeUser, resetTables, db, t } from "../test/helpers";
import { mediaRoot } from "../lib/media-store";

/**
 * Uploads go to a scratch directory, not `public/media`.
 *
 * `MEDIA_ROOT` is read through `env`, which is parsed once at import, so it
 * is set here before anything imports the app. Vitest loads this file after
 * the helpers, so the value has to be in place before `mediaRoot()` is
 * first called — it is only called per request, so assigning it here is in
 * time.
 */
const scratch = await mkdtemp(path.join(tmpdir(), "media-test-"));
process.env.MEDIA_ROOT = scratch;

afterAll(async () => {
  await rm(scratch, { recursive: true, force: true });
});

/** A real PNG, generated rather than committed as a fixture. */
async function png(width = 1200, height = 800): Promise<Buffer> {
  return sharp({
    create: {
      width,
      height,
      channels: 3,
      background: { r: 20, g: 120, b: 90 },
    },
  })
    .png()
    .toBuffer();
}

describe("media upload", () => {
  beforeEach(resetTables);

  it("refuses an upload from someone who is not staff", async () => {
    const traveller = await makeUser("traveller");
    await api()
      .post("/api/v1/media?alt=A%20hill&filename=hill.png")
      .set("Cookie", traveller.auth)
      .set("Content-Type", "image/png")
      .send(await png())
      .expect(403);

    await api()
      .post("/api/v1/media?alt=A%20hill&filename=hill.png")
      .set("Content-Type", "image/png")
      .send(await png())
      .expect(401);
  });

  it("stores a photograph, its variants and its dimensions", async () => {
    const staff = await makeUser("staff");
    const created = await api()
      .post(
        "/api/v1/media?alt=A%20green%20hill&filename=hill.png&tags=hill,test",
      )
      .set("Cookie", staff.auth)
      .set("Content-Type", "image/png")
      .send(await png(1200, 800))
      .expect(201);

    const row = created.body.data;
    expect(row.path).toMatch(/^\/media\/[0-9a-f-]{36}\.webp$/);
    // Re-encoded, whatever arrived.
    expect(row.mimeType).toBe("image/webp");
    expect(row.width).toBe(1200);
    expect(row.height).toBe(800);
    expect(row.alt).toBe("A green hill");
    expect(row.tags).toEqual(["hill", "test"]);
    // 1200 is under the 1600 canonical, so both buckets are below it.
    expect(row.variantWidths).toEqual([400, 800]);
    expect(row.originalFilename).toBe("hill.png");

    const files = await readdir(mediaRoot());
    const id = path.basename(row.path, ".webp");
    expect(files).toContain(`${id}.webp`);
    expect(files).toContain(`${id}-400.webp`);
    expect(files).toContain(`${id}-800.webp`);
  });

  it("does not upscale a small original, and writes only the smaller buckets", async () => {
    const staff = await makeUser("staff");
    const created = await api()
      .post("/api/v1/media?alt=&filename=small.png")
      .set("Cookie", staff.auth)
      .set("Content-Type", "image/png")
      .send(await png(600, 400))
      .expect(201);

    expect(created.body.data.width).toBe(600);
    // 800 is wider than the original, so only the 400 bucket is written.
    expect(created.body.data.variantWidths).toEqual([400]);

    const id = path.basename(created.body.data.path, ".webp");
    const files = await readdir(mediaRoot());
    expect(files).toContain(`${id}-400.webp`);
    expect(files).not.toContain(`${id}-800.webp`);
  });

  it("accepts empty alt text as a deliberate choice, but requires the field", async () => {
    const staff = await makeUser("staff");
    await api()
      .post("/api/v1/media?alt=&filename=decorative.png")
      .set("Cookie", staff.auth)
      .set("Content-Type", "image/png")
      .send(await png(400, 400))
      .expect(201);

    await api()
      .post("/api/v1/media?filename=no-alt.png")
      .set("Cookie", staff.auth)
      .set("Content-Type", "image/png")
      .send(await png(400, 400))
      .expect(400);
  });

  it("rejects a file that is not an image, whatever it claims to be", async () => {
    const staff = await makeUser("staff");
    // Earlier tests in this run share the scratch directory, so count the
    // difference rather than asserting the directory is empty.
    const before = (await readdir(mediaRoot())).length;
    const res = await api()
      .post("/api/v1/media?alt=x&filename=evil.png")
      .set("Cookie", staff.auth)
      .set("Content-Type", "image/png")
      .send(Buffer.from("#!/bin/sh\nrm -rf /\n"))
      .expect(400);
    expect(res.body.error.message).toMatch(/could not be read as an image/i);

    // Nothing reached the disk.
    expect((await readdir(mediaRoot())).length).toBe(before);
  });

  it("rejects a content type that is not an accepted image", async () => {
    const staff = await makeUser("staff");
    await api()
      .post("/api/v1/media?alt=x&filename=doc.svg")
      .set("Cookie", staff.auth)
      .set("Content-Type", "image/svg+xml")
      .send(Buffer.from('<svg onload="alert(1)"></svg>'))
      .expect(400);
  });
});

describe("serving the files", () => {
  beforeEach(resetTables);

  it("404s a path that is not on disk, rather than erroring", async () => {
    // serve-static's own error is not an ApiError, so throwing it reached the
    // error handler and reported a mistyped path as a broken server.
    await api().get("/media/nope.webp").expect(404);
  });

  it("serves an uploaded file and its variants", async () => {
    const staff = await makeUser("staff");
    const created = await api()
      .post("/api/v1/media?alt=x&filename=served.png")
      .set("Cookie", staff.auth)
      .set("Content-Type", "image/png")
      .send(await png(1000, 700))
      .expect(201);

    const stored = created.body.data.path as string;
    const canonical = await api().get(stored).expect(200);
    expect(canonical.headers["content-type"]).toMatch(/image\/webp/);
    await api()
      .get(stored.replace(/\.webp$/, "-400.webp"))
      .expect(200);
  });
});

describe("media library", () => {
  beforeEach(resetTables);

  async function upload(staffAuth: string, filename: string, alt = "x") {
    const res = await api()
      .post(`/api/v1/media?alt=${encodeURIComponent(alt)}&filename=${filename}`)
      .set("Cookie", staffAuth)
      .set("Content-Type", "image/png")
      .send(await png(500, 500))
      .expect(201);
    return res.body.data;
  }

  it("lists, searches and is staff-only", async () => {
    const staff = await makeUser("staff");
    await upload(staff.auth, "kaziranga.png", "A rhino");
    await upload(staff.auth, "shillong.png", "A market");

    await api().get("/api/v1/media").expect(401);

    const list = await api()
      .get("/api/v1/media")
      .set("Cookie", staff.auth)
      .expect(200);
    expect(list.body.meta.total).toBe(2);

    const search = await api()
      .get("/api/v1/media?q=rhino")
      .set("Cookie", staff.auth)
      .expect(200);
    expect(search.body.meta.total).toBe(1);
    expect(search.body.data[0].originalFilename).toBe("kaziranga.png");
  });

  it("edits alt text without touching the file", async () => {
    const staff = await makeUser("staff");
    const row = await upload(staff.auth, "a.png", "before");
    const patched = await api()
      .patch(`/api/v1/media/${row.id}`)
      .set("Cookie", staff.auth)
      .send({ alt: "after" })
      .expect(200);
    expect(patched.body.data.alt).toBe("after");
    expect(patched.body.data.path).toBe(row.path);
  });

  it("deletes the row and every file with it", async () => {
    const staff = await makeUser("staff");
    const row = await upload(staff.auth, "gone.png");
    const id = path.basename(row.path, ".webp");

    await api()
      .delete(`/api/v1/media/${row.id}`)
      .set("Cookie", staff.auth)
      .expect(204);

    const files = await readdir(mediaRoot());
    expect(files.filter((f) => f.startsWith(id))).toEqual([]);
    const [gone] = await db
      .select()
      .from(t.media)
      .where(eq(t.media.id, row.id));
    expect(gone).toBeUndefined();
  });

  it("refuses to delete an image a page is still using", async () => {
    const staff = await makeUser("staff");
    const row = await upload(staff.auth, "used.png");

    await db.insert(t.destinations).values({
      slug: "assam",
      name: "Assam",
      tagline: "Tea and the Brahmaputra",
      intro: "The valley.",
      region: "central",
      tint: "moss",
      gateway: "Guwahati",
      heroAlt: "A tea garden",
      image: row.path,
    });

    const res = await api()
      .delete(`/api/v1/media/${row.id}`)
      .set("Cookie", staff.auth)
      .expect(409);
    expect(res.body.error.message).toMatch(/still used by 1 record/i);
    expect(res.body.error.message).toMatch(/Assam/);

    // The file is still there, because the delete did not happen.
    const files = await readdir(mediaRoot());
    expect(files).toContain(path.basename(row.path));
  });
});
