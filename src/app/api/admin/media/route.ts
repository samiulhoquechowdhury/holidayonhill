import { NextResponse } from "next/server";
import { apiFetch } from "@/lib/api";
import { requireOffice } from "@/lib/office-session";

/**
 * The browser's way into the media API.
 *
 * The picker runs in the browser, and the browser cannot call the API
 * directly: the session cookie belongs to this origin, and the API is on
 * another one. `apiFetch` already knows how to turn that cookie into the
 * bearer token the API wants, so this is a thin pass-through that keeps the
 * credential on the server.
 *
 * It is not a general proxy. Only the two shapes the picker needs are
 * forwarded, and `requireOffice` runs first on both — forwarding an
 * arbitrary path would hand any signed-in traveller the whole staff API.
 */

const MAX_BYTES = 15 * 1024 * 1024;

const ACCEPTED = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
  "image/tiff",
]);

export async function GET(request: Request) {
  await requireOffice();

  const url = new URL(request.url);
  const query = new URLSearchParams();
  for (const key of ["q", "tag", "limit", "offset"]) {
    const value = url.searchParams.get(key);
    if (value) query.set(key, value);
  }

  const result = await apiFetch<unknown[]>(`/media?${query}`);
  if (!result.ok)
    return NextResponse.json(
      { error: result.error },
      { status: result.status },
    );
  return NextResponse.json({ data: result.data, meta: result.meta });
}

export async function POST(request: Request) {
  await requireOffice();

  const type = request.headers.get("content-type")?.split(";")[0]?.trim() ?? "";
  if (!ACCEPTED.has(type))
    return NextResponse.json(
      {
        error: {
          code: "bad_request",
          message: "Choose a JPEG, PNG, WebP or AVIF image.",
        },
      },
      { status: 400 },
    );

  /*
   * Buffered here as well as at the API, so an oversized file is refused by
   * the server the browser is already talking to rather than after a second
   * hop. The API enforces the same ceiling and is the one that counts.
   */
  const body = await request.arrayBuffer();
  if (body.byteLength === 0 || body.byteLength > MAX_BYTES)
    return NextResponse.json(
      {
        error: {
          code: "bad_request",
          message: "Images must be between 1 byte and 15 MB.",
        },
      },
      { status: 400 },
    );

  const url = new URL(request.url);
  const query = new URLSearchParams({
    alt: url.searchParams.get("alt") ?? "",
    filename: url.searchParams.get("filename") ?? "upload",
  });
  const tags = url.searchParams.get("tags");
  if (tags) query.set("tags", tags);

  const result = await apiFetch<{ path: string; alt: string }>(
    `/media?${query}`,
    { method: "POST", headers: { "content-type": type }, body },
  );
  if (!result.ok)
    return NextResponse.json(
      { error: result.error },
      { status: result.status },
    );
  return NextResponse.json({ data: result.data }, { status: 201 });
}
