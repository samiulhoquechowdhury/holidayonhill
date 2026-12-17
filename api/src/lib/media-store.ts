import { randomUUID } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import type { Metadata } from "sharp";
import { env } from "../env";

/**
 * Turning an uploaded photograph into the three files the site expects.
 *
 * ## The contract this has to meet
 *
 * `src/lib/image-loader.ts` does not resize anything at request time. It
 * rewrites `/media/x.webp` to `/media/x-800.webp` for the 800px candidate in
 * a `srcset`, and serves whatever is on disk. So the widths are not an
 * optimisation this module may skip: a missing `-400` is a broken image at a
 * breakpoint nobody tests on a desktop. All three are written together, or
 * the upload fails and nothing is written at all.
 *
 * Keep `BUCKETS` identical to the loader's.
 */
const BUCKETS = [400, 800] as const;

/** The canonical file's width. Narrower originals are never upscaled. */
const CANONICAL_WIDTH = 1600;

/**
 * What a caller may upload.
 *
 * SVG is absent deliberately and must stay absent: it is a document, not a
 * picture, and it can carry script that runs against this origin when the
 * browser opens it directly. Everything here is a raster format that sharp
 * re-encodes to WebP, which discards any payload hidden in the original.
 */
export const ACCEPTED_INPUT = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
  "image/tiff",
] as const;

export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

export type StoredImage = {
  /** The path the site serves, always the canonical file: `/media/<id>.webp`. */
  path: string;
  width: number;
  height: number;
  byteSize: number;
  variantWidths: number[];
};

/** Absolute directory the files live in. Relative values resolve from `api/`. */
export function mediaRoot(): string {
  return path.resolve(process.cwd(), env.MEDIA_ROOT);
}

/**
 * Decode, re-encode and write the three files.
 *
 * The buffer is never trusted. `sharp` parses it to find out what it really
 * is, so a `.jpg` that is actually a shell script fails here rather than
 * reaching the disk, and the declared content type is only a hint. The name
 * on disk is a fresh uuid, which also settles path traversal, collisions and
 * unicode filenames in one go — the caller's filename is kept in the database
 * for searching and never touches the filesystem.
 */
export async function storeImage(buffer: Buffer): Promise<StoredImage> {
  let meta: Metadata;
  try {
    meta = await sharp(buffer).metadata();
  } catch {
    throw new Error("unreadable");
  }
  if (!meta.width || !meta.height) throw new Error("unreadable");
  if (!meta.format || !ACCEPTED_INPUT.includes(`image/${meta.format}` as never))
    throw new Error("unsupported");

  const id = randomUUID();
  const root = mediaRoot();
  await mkdir(root, { recursive: true });

  const written: string[] = [];
  try {
    /*
     * `withoutEnlargement` is what keeps a small original honest: a 900px
     * photograph stays 900px and the loader still finds every file, rather
     * than three upscaled copies pretending to be sharp.
     */
    const canonical = await sharp(buffer)
      .rotate() // Honour EXIF orientation, then drop it with the metadata.
      .resize({ width: CANONICAL_WIDTH, withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer({ resolveWithObject: true });

    const canonicalPath = path.join(root, `${id}.webp`);
    await writeFile(canonicalPath, canonical.data);
    written.push(canonicalPath);

    const variantWidths: number[] = [];
    for (const bucket of BUCKETS) {
      if (bucket >= canonical.info.width) continue;
      const variant = await sharp(buffer)
        .rotate()
        .resize({ width: bucket, withoutEnlargement: true })
        .webp({ quality: 80 })
        .toBuffer();
      const variantPath = path.join(root, `${id}-${bucket}.webp`);
      await writeFile(variantPath, variant);
      written.push(variantPath);
      variantWidths.push(bucket);
    }

    return {
      path: `/media/${id}.webp`,
      width: canonical.info.width,
      height: canonical.info.height,
      byteSize: canonical.info.size,
      variantWidths,
    };
  } catch (error) {
    // Never leave a half-written set behind: the loader would 404 on it.
    await Promise.all(written.map((f) => rm(f, { force: true })));
    throw error;
  }
}

/**
 * Remove a stored image and its variants.
 *
 * Takes the database row's `path` and derives the rest, so a caller cannot
 * aim this at an arbitrary file: the basename is checked against the shape
 * `storeImage` writes, and anything else is ignored rather than unlinked.
 */
export async function deleteStored(
  storedPath: string,
  variantWidths: number[],
): Promise<void> {
  const name = path.basename(storedPath);
  if (!/^[0-9a-f-]{36}\.webp$/.test(name)) return;
  const id = name.replace(/\.webp$/, "");
  const root = mediaRoot();
  await Promise.all([
    rm(path.join(root, `${id}.webp`), { force: true }),
    ...variantWidths.map((w) =>
      rm(path.join(root, `${id}-${w}.webp`), { force: true }),
    ),
  ]);
}
