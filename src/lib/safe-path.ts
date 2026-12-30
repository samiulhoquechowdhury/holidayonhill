/**
 * Is this a value we are willing to redirect to after signing in?
 *
 * `?redirectTo=https://example.com` on a sign-in link is an open redirect: it
 * makes a link that genuinely starts on this site and lands on somebody
 * else's, which is what makes a phishing page plausible. So anything not
 * beginning with a single `/` is discarded.
 *
 * `//host` is rejected because a protocol-relative URL is absolute, and
 * `/\host` for the same reason — browsers normalise a backslash to a forward
 * slash in the authority position, so it is `//host` wearing a disguise.
 *
 * A query string is deliberately allowed through: carrying the office
 * filters across a sign-in is the whole point of `redirectTo`, and a query on
 * a path that is already same-site cannot change where it lands.
 *
 * ## Why this is its own module
 *
 * It lived in `auth-actions.ts`, which the sign-in and register pages already
 * import — but that file is `"use server"`, and every export of a server
 * module must be an async function, because each one becomes an HTTP
 * endpoint. A shared predicate cannot live there. Three copies of the rule in
 * three files was the alternative, and the copies had already drifted.
 */
export function isSafePath(value: string | undefined): value is string {
  if (!value || !value.startsWith("/")) return false;
  return !value.startsWith("//") && !value.startsWith("/\\");
}
