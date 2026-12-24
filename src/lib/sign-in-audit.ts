import "server-only";

import { headers } from "next/headers";
import { db } from "@/lib/db";
import { auditLog } from "@/lib/db/schema";

/**
 * Record a sign-in, successful or not.
 *
 * ## Why here and not in the API
 *
 * The password is verified in `src/auth.ts`; the API never sees it and has
 * no way to know an attempt happened. The alternative — this app telling the
 * API "somebody signed in" over HTTP — is an endpoint that writes an audit
 * entry on a caller's say-so, which is worth not having at all.
 *
 * ## Why failures are recorded too
 *
 * "Who is signing in" is only half the question somebody asks of a log like
 * this. The other half is who is *trying*: six failures against one address
 * in two minutes is the thing worth seeing, and an entry only written on
 * success cannot show it. The email attempted is recorded even when it
 * matches no account, with a null actor — that is what makes an attack on an
 * address that does not exist visible rather than invisible.
 *
 * **No password, correct or not, is recorded in any form**, and neither is
 * anything derived from one. The entry says an attempt failed, not what was
 * typed.
 *
 * ## Why a failure here is swallowed
 *
 * The same reason the API's `recordAudit` swallows one: an audit write must
 * never fail the operation it records. Throwing here would turn a logging
 * problem into "your password is wrong" for somebody whose password was
 * right. The failure goes to the server log instead.
 */
export async function recordSignIn(entry: {
  /** Null when the address matches no account, or no usable password. */
  userId: string | null;
  email: string;
  outcome: "ok" | "failed";
}): Promise<void> {
  try {
    const head = await headers();

    await db.insert(auditLog).values({
      actorUserId: entry.userId,
      actorEmail: entry.email,
      action: entry.outcome === "ok" ? "login" : "login-failed",
      /*
       * `entity` is not nullable and every reader groups by it, so a sign-in
       * is an event on the `users` table rather than a special empty value
       * that each query then has to remember to allow for.
       */
      entity: "users",
      entityId: entry.userId,
      entityLabel: entry.email,
      ipAddress: clientIp(head),
      userAgent: head.get("user-agent"),
    });
  } catch (err) {
    console.error("[audit] sign-in write failed", err);
  }
}

/**
 * The visitor's address, as far as it can be known.
 *
 * Railway terminates TLS and proxies, so the socket address is always the
 * proxy's. `x-forwarded-for` is a list appended to by each hop, and **the
 * client controls the left-hand end of it** — anybody can send
 * `x-forwarded-for: 10.0.0.1` and have it appear first. The entry closest to
 * this server is the last one, which is the only one a proxy in front of us
 * actually wrote, so that is the one taken.
 *
 * It is still worth recording with that caveat understood: in a log read by a
 * person deciding whether six failures came from one place, a proxy-written
 * address is evidence. It is not an access control and nothing authorises on
 * it.
 */
function clientIp(head: Headers): string | null {
  const forwarded = head.get("x-forwarded-for");
  if (forwarded) {
    const hops = forwarded
      .split(",")
      .map((hop) => hop.trim())
      .filter(Boolean);
    if (hops.length > 0) return hops[hops.length - 1] ?? null;
  }
  return head.get("x-real-ip");
}
