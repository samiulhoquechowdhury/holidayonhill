"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export type SessionUser = { name: string | null; email: string | null };

/**
 * Who is signed in, for the site chrome.
 *
 * `undefined` while it is being found out, `null` when nobody is, otherwise
 * the user. Read from Auth.js's own `/api/auth/session` in the browser
 * rather than with `auth()` in the root layout: that would make every page
 * on the site dynamic just to put a name in a button.
 *
 * Read again on each navigation, because signing in and out are redirects
 * the header survives — without that it would keep saying "Sign in" on the
 * account page you were just sent to.
 */
export function useSessionUser(): SessionUser | null | undefined {
  const pathname = usePathname();
  const [user, setUser] = useState<SessionUser | null | undefined>(undefined);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/auth/session", {
      signal: controller.signal,
      cache: "no-store",
      credentials: "same-origin",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            user?: { name?: string | null; email?: string | null };
          } | null,
        ) => {
          setUser(
            data?.user
              ? { name: data.user.name ?? null, email: data.user.email ?? null }
              : null,
          );
        },
      )
      .catch((error: unknown) => {
        if ((error as Error)?.name !== "AbortError") setUser(null);
      });
    return () => controller.abort();
  }, [pathname]);

  return user;
}

/** First name, else the part of the email before the @. */
export function shortName(user: SessionUser): string {
  const first =
    user.name?.trim().split(/\s+/)[0] || user.email?.split("@")[0] || "Account";
  return first.length > 12 ? `${first.slice(0, 11)}…` : first;
}
