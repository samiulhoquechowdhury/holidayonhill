import { Router, type Request } from "express";
import express from "express";
import { and, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db/client";
import * as t from "../db/schema/index";
import { ApiError, asyncHandler, pagination, parseOr400 } from "../lib/http";
import { recordAudit } from "../lib/audit";
import { requireStaff } from "../middleware/session";
import {
  ACCEPTED_INPUT,
  MAX_UPLOAD_BYTES,
  deleteStored,
  storeImage,
} from "../lib/media-store";

/**
 * The image library.
 *
 * ## Why the body is raw bytes and not multipart
 *
 * The only client is our own admin, which has a `File` from an `<input>` and
 * can `fetch` it as the body directly. Multipart would buy nothing here and
 * cost a parser dependency in the request path of an authenticated upload —
 * historically a steady source of advisories. The metadata that would have
 * been form fields travels as query parameters instead.
 */
export const mediaRouter: Router = Router();

const metadata = z.object({
  /*
   * Required, and empty string is a valid answer. The column is not nullable
   * because a library that lets alt text be skipped stops having any within
   * a week; a decorative image should say so by choosing "".
   */
  alt: z.string().max(300),
  filename: z.string().min(1).max(300),
  /* Parsed by `splitTags` rather than a zod transform, so that the schema's
     input and output types stay identical and `parseOr400` can infer them. */
  tags: z.string().max(600).optional(),
});

function splitTags(raw: string | undefined): string[] {
  return (raw ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 20);
}

/* -------------------------------------------------------------------- */
/* GET / — the library                                                   */
/* -------------------------------------------------------------------- */
mediaRouter.get(
  "/",
  requireStaff,
  asyncHandler(async (req, res) => {
    const { limit, offset } = pagination(req);
    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    const tag = typeof req.query.tag === "string" ? req.query.tag.trim() : "";

    const filters: SQL[] = [];
    if (q)
      filters.push(
        or(
          ilike(t.media.originalFilename, `%${q}%`),
          ilike(t.media.alt, `%${q}%`),
        ) as SQL,
      );
    if (tag) filters.push(sql`${tag} = any(${t.media.tags})`);
    const where = filters.length ? and(...filters) : undefined;

    const [rows, [counted]] = await Promise.all([
      db
        .select()
        .from(t.media)
        .where(where)
        .orderBy(desc(t.media.createdAt))
        .limit(limit)
        .offset(offset),
      db
        .select({ total: sql<number>`count(*)::int` })
        .from(t.media)
        .where(where),
    ]);

    res.json({
      data: rows,
      meta: { total: counted?.total ?? 0, limit, offset },
    });
  }),
);

/* -------------------------------------------------------------------- */
/* POST / — upload                                                       */
/* -------------------------------------------------------------------- */
mediaRouter.post(
  "/",
  requireStaff,
  /*
   * `limit` rejects an oversized body before it is buffered, so a large file
   * costs the connection rather than the memory. `type` keeps anything that
   * is not a declared image out of the raw parser entirely — the declared
   * type is still only a hint, and sharp decides what the bytes really are.
   */
  express.raw({ type: [...ACCEPTED_INPUT], limit: MAX_UPLOAD_BYTES }),
  asyncHandler(async (req: Request, res) => {
    const body = req.body;
    if (!Buffer.isBuffer(body) || body.length === 0)
      throw ApiError.badRequest(
        "Send the image as the request body, with its content type set.",
      );

    const meta = parseOr400(metadata, req.query);

    let stored;
    try {
      stored = await storeImage(body);
    } catch (error) {
      const reason = (error as Error).message;
      if (reason === "unreadable")
        throw ApiError.badRequest(
          "That file could not be read as an image. If it is a photograph, " +
            "re-export it and try again.",
        );
      if (reason === "unsupported")
        throw ApiError.badRequest(
          "That image format is not accepted. Use JPEG, PNG, WebP or AVIF.",
        );
      throw error;
    }

    const [row] = await db
      .insert(t.media)
      .values({
        path: stored.path,
        originalFilename: meta.filename,
        mimeType: "image/webp",
        byteSize: stored.byteSize,
        width: stored.width,
        height: stored.height,
        alt: meta.alt,
        tags: splitTags(meta.tags),
        variantWidths: stored.variantWidths,
        uploadedByUserId: req.user?.id ?? null,
      })
      .returning();

    if (!row) throw new Error("media insert returned no row");
    await recordAudit(req, {
      action: "create",
      entity: "media",
      entityId: row.id,
      entityLabel: row.originalFilename,
      after: row,
    });
    res.status(201).json({ data: row });
  }),
);

/* -------------------------------------------------------------------- */
/* PATCH /:id — alt text and tags                                        */
/* -------------------------------------------------------------------- */
const patchBody = z
  .object({
    alt: z.string().max(300).optional(),
    tags: z.array(z.string().min(1).max(60)).max(20).optional(),
  })
  .strict();

mediaRouter.patch(
  "/:id",
  requireStaff,
  asyncHandler(async (req, res) => {
    const patch = parseOr400(patchBody, req.body);
    const [before] = await db
      .select()
      .from(t.media)
      .where(eq(t.media.id, req.params.id as string));
    if (!before) throw ApiError.notFound("That image is not in the library.");

    const [row] = await db
      .update(t.media)
      .set(patch)
      .where(eq(t.media.id, before.id))
      .returning();

    await recordAudit(req, {
      action: "update",
      entity: "media",
      entityId: before.id,
      entityLabel: before.originalFilename,
      before,
      after: row,
    });
    res.json({ data: row });
  }),
);

/* -------------------------------------------------------------------- */
/* DELETE /:id                                                           */
/* -------------------------------------------------------------------- */
mediaRouter.delete(
  "/:id",
  requireStaff,
  asyncHandler(async (req, res) => {
    const [before] = await db
      .select()
      .from(t.media)
      .where(eq(t.media.id, req.params.id as string));
    if (!before) throw ApiError.notFound("That image is not in the library.");

    /*
     * Nothing links `media` to the content tables — an image is referenced by
     * its path in a text column, so the database cannot refuse this delete
     * the way it refuses deleting a tour with bookings. Rather than leave the
     * caller to find out by looking at the site, say where it is still used
     * and make them clear it first.
     */
    const used = await inUse(before.path);
    if (used.length)
      throw ApiError.conflict(
        `That image is still used by ${used.length} ` +
          `${used.length === 1 ? "record" : "records"} ` +
          `(${used.slice(0, 3).join(", ")}${used.length > 3 ? ", …" : ""}). ` +
          `Replace it there first.`,
      );

    await db.delete(t.media).where(eq(t.media.id, before.id));
    await deleteStored(before.path, before.variantWidths);
    await recordAudit(req, {
      action: "delete",
      entity: "media",
      entityId: before.id,
      entityLabel: before.originalFilename,
      before,
    });
    res.status(204).end();
  }),
);

/**
 * Which content rows still point at this path.
 *
 * Every table with an `image` column is checked. The list is explicit rather
 * than derived so that adding a table with images is a deliberate edit here
 * — a silent miss would let a delete break a page.
 */
async function inUse(imagePath: string): Promise<string[]> {
  const checks: { label: string; rows: Promise<{ name: string }[]> }[] = [
    {
      label: "tour",
      rows: db
        .select({ name: t.tours.title })
        .from(t.tours)
        .where(eq(t.tours.image, imagePath)),
    },
    {
      label: "expedition",
      rows: db
        .select({ name: t.motorcycleTours.title })
        .from(t.motorcycleTours)
        .where(eq(t.motorcycleTours.image, imagePath)),
    },
    {
      label: "homestay",
      rows: db
        .select({ name: t.homestays.name })
        .from(t.homestays)
        .where(eq(t.homestays.image, imagePath)),
    },
    {
      label: "event",
      rows: db
        .select({ name: t.events.name })
        .from(t.events)
        .where(eq(t.events.image, imagePath)),
    },
    {
      label: "destination",
      rows: db
        .select({ name: t.destinations.name })
        .from(t.destinations)
        .where(eq(t.destinations.image, imagePath)),
    },
    {
      label: "campsite",
      rows: db
        .select({ name: t.campsites.name })
        .from(t.campsites)
        .where(eq(t.campsites.image, imagePath)),
    },
    {
      label: "dining",
      rows: db
        .select({ name: t.diningExperiences.name })
        .from(t.diningExperiences)
        .where(eq(t.diningExperiences.image, imagePath)),
    },
  ];

  const found: string[] = [];
  for (const check of checks) {
    for (const row of await check.rows)
      found.push(`${check.label} “${row.name}”`);
  }
  return found;
}
