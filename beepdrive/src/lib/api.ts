/**
 * Reading the catalogue from the shared API.
 *
 * ## Why this site has no database connection
 *
 * It could have one — the database is right there. It deliberately does not.
 * The fleet, the availability rule and the quote all live behind the Express
 * API, and a second service reading the tables directly would be a second
 * place that has to agree about what "published" means and how a weekly rate
 * combines with a daily one. The first time the two disagreed, one site would
 * quote a price the other would not honour.
 *
 * So: this reads the same endpoints the main site's admin writes through.
 *
 * ## Results, not exceptions
 *
 * A failed fetch returns `{ ok: false }` rather than throwing. A fleet page
 * that cannot reach the API should say so above an otherwise working site,
 * not replace the whole page with an error boundary.
 */

export type ApiResult<T> =
  | { ok: true; data: T; meta?: Record<string, unknown> }
  | {
      ok: false;
      error: {
        code: string;
        message: string;
        details?: Record<string, string>;
      };
    };

function base(): string {
  const url = process.env.NEXT_PUBLIC_API_URL;
  if (!url) {
    throw new Error(
      "NEXT_PUBLIC_API_URL is not set. BeepDrive reads its fleet from the shared API and cannot render without it.",
    );
  }
  return url.replace(/\/$/, "");
}

export async function apiFetch<T>(
  path: string,
  init?: RequestInit,
): Promise<ApiResult<T>> {
  const headers = new Headers(init?.headers);
  headers.set("accept", "application/json");
  if (init?.body && !headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(`${base()}${path}`, {
      ...init,
      headers,
      /*
       * Never cached. The fleet carries live prices and live availability,
       * and Next would otherwise cache a GET in a server component for the
       * life of the build — so a price changed in the admin would not appear
       * until the next deploy.
       */
      cache: "no-store",
    });
  } catch {
    return {
      ok: false,
      error: {
        code: "unreachable",
        message: "We could not reach our booking system just now.",
      },
    };
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    /* A non-JSON body from a proxy or a gateway. Handled below. */
  }

  if (!response.ok) {
    const body = payload as {
      error?: {
        code?: string;
        message?: string;
        details?: Record<string, string>;
      };
    } | null;
    return {
      ok: false,
      error: {
        code: body?.error?.code ?? "request_failed",
        message: body?.error?.message ?? "Something went wrong at our end.",
        details: body?.error?.details,
      },
    };
  }

  const body = payload as { data: T; meta?: Record<string, unknown> };
  return { ok: true, data: body.data, meta: body.meta };
}
