import { NextResponse, type NextRequest } from "next/server";

/**
 * Remembers where an office visitor was going before they were sent to sign in.
 *
 * ## This is not the guard
 *
 * `src/app/admin/(guarded)/layout.tsx` is, and it stays there for the reason
 * written up in that file: the role is read from the user row in Postgres so
 * a demotion takes effect at once, and the edge runtime this middleware runs
 * on has no database connection. Nothing here decides who may enter.
 *
 * What it decides is only the *destination* of a redirect that was going to
 * happen anyway. A layout cannot see the request URL — Next gives a server
 * component its own `searchParams` but never the path a layout is wrapping —
 * so `requireOfficePage()` could only ever send a signed-out visitor to the
 * bare `/admin`. Somebody following a link to a filtered bookings view, or
 * returning to a bookmarked one after their session lapsed, signed in and
 * landed on the dashboard with their filters gone.
 *
 * Middleware is the one place that does see the whole URL, so it is the one
 * place that can carry it across the sign-in.
 *
 * ## Why only the absence of a cookie is checked
 *
 * Reading the cookie's *contents* here would be trusting the thing an
 * attacker controls, which is exactly what the layout comment warns against.
 * Its presence is not evidence of anything and is not treated as any: a
 * request that has one falls through to the layout, which does the real
 * check against the database and bounces a traveller or a forged cookie
 * itself. A request with no cookie at all cannot possibly be signed in, and
 * that is the only case redirected from here.
 *
 * The effect is a better redirect target for signed-out visitors and no
 * change whatsoever to who gets in.
 */

/*
 * Auth.js prefixes the cookie with `__Secure-` over HTTPS and omits it on
 * plain HTTP, so production and local development send different names for
 * the same thing. The v4 names are here for the same reason the API keeps
 * them: a session issued before the upgrade should not be dropped.
 */
const SESSION_COOKIES = [
  "__Secure-authjs.session-token",
  "authjs.session-token",
  "__Secure-next-auth.session-token",
  "next-auth.session-token",
] as const;

export function middleware(req: NextRequest) {
  const hasCookie = SESSION_COOKIES.some(
    (name) => req.cookies.get(name)?.value,
  );
  if (hasCookie) return NextResponse.next();

  /*
   * `pathname + search`, not `href`: the sign-in page only accepts a
   * same-site path, and handing it an absolute URL would be an open redirect
   * if its guard ever slipped. The hash is not available server-side at all —
   * browsers never send it — so there is nothing to lose there.
   */
  const target = `${req.nextUrl.pathname}${req.nextUrl.search}`;

  const signIn = new URL("/sign-in", req.nextUrl);
  signIn.searchParams.set("redirectTo", target);
  return NextResponse.redirect(signIn);
}

export const config = {
  /*
   * `/admin/login` is excluded because it is itself a redirect to `/sign-in`,
   * kept for bookmarks; redirecting it from here would work but would put a
   * useless `redirectTo=/admin/login` on the form. Everything else under
   * `/admin` is matched, including routes that do not exist yet — a page
   * added outside the `(guarded)` folder is not protected by this and must
   * still go inside it.
   */
  matcher: ["/admin/:path((?!login$).*)", "/admin"],
};
