"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { usePathname } from "next/navigation";
import { signOutAction } from "@/app/(account)/auth-actions";
import { cn } from "@/lib/cn";

export const ACCOUNT_LINKS = [
  { href: "/account", label: "Overview", icon: "home" },
  { href: "/account/bookings", label: "Bookings", icon: "ticket" },
  { href: "/account/trips", label: "Itineraries", icon: "route" },
  { href: "/account/permits", label: "Permits", icon: "stamp" },
  { href: "/account/details", label: "Your details", icon: "person" },
] as const;

/**
 * The account's own navigation.
 *
 * A sidebar on a wide screen and a scrolling row of pills on a phone — the
 * account is a small app inside the site, and every screen in it is one tap
 * from every other. Sign out sits at the foot, apart from the sections, so
 * it is never hit while reaching for one of them.
 */
export function AccountSidebar({
  name,
  email,
}: {
  name: string | null;
  email: string;
}) {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === "/account" ? pathname === "/account" : pathname.startsWith(href);

  const initial = (name || email).trim().charAt(0).toUpperCase();

  return (
    <aside className="lg:sticky lg:top-[calc(var(--header-h)+2rem)] lg:self-start">
      {/*
        The member card. On a phone it shows on the Overview tab only — on
        every other tab it would be the same block pushed above the content
        five times over, where an app shows the profile once, at home.
      */}
      <div
        className={cn(
          "relative isolate overflow-hidden rounded-[var(--radius-card)] bg-night p-5 text-night-text",
          pathname !== "/account" && "max-lg:hidden",
        )}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -right-12 -z-10 size-48 rounded-full bg-[radial-gradient(circle,rgb(214_120_72/0.45),transparent_70%)]"
        />
        <p className="u-label text-night-text/60">
          Holiday on Hill · Traveller
        </p>
        <div className="mt-5 flex items-center gap-4">
          <span
            aria-hidden="true"
            className="grid size-12 shrink-0 place-items-center rounded-full bg-paper font-display text-22 text-ink ring-4 ring-white/10"
          >
            {initial}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-18">
              {name || "Traveller"}
            </span>
            <span className="block truncate text-14 text-night-text/65">
              {email}
            </span>
          </span>
        </div>
      </div>

      <nav aria-label="Account" className="mt-4 hidden lg:block">
        <ul className="flex flex-col gap-1">
          {ACCOUNT_LINKS.map((link) => {
            const active = isActive(link.href);
            return (
              <li key={link.href} className="shrink-0">
                <Link
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 items-center gap-3 rounded-[var(--radius-input)] px-4 text-16 whitespace-nowrap transition-colors duration-[var(--dur-micro)] ease-brand",
                    active
                      ? "bg-ink text-night-text"
                      : "text-ink-soft hover:bg-shell hover:text-ink",
                  )}
                >
                  <Icon name={link.icon} />
                  {link.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <MobileTabBar isActive={isActive} />

      <form
        action={signOutAction}
        className="mt-4 hidden border-t border-[var(--ink-hairline)] pt-4 lg:block"
      >
        <button
          type="submit"
          className="flex min-h-11 w-full items-center gap-3 rounded-[var(--radius-input)] px-4 text-16 text-ink-soft transition-colors hover:bg-shell hover:text-ink"
        >
          <Icon name="exit" />
          Sign out
        </button>
      </form>
    </aside>
  );
}

/** Sign out, for the foot of the page on a phone, where there is no sidebar. */
/**
 * The account's navigation on a phone: a tab bar fixed to the foot of the
 * screen, the way a native app does it.
 *
 * Five destinations is the most a bottom bar should carry, and these are
 * exactly five. Each has an icon *and* a label — icon-only tabs make people
 * guess. The bar clears the home indicator through `safe-area-inset-bottom`,
 * and the page under it is padded by the same amount in the layout, so the
 * last line of content is never hidden behind it.
 *
 * The highlight behind the current tab is one element moved with a shared
 * `layoutId`, so switching tabs slides it across rather than blinking.
 */
const TAB_LABEL: Record<string, string> = {
  "/account": "Overview",
  "/account/bookings": "Bookings",
  "/account/trips": "Trips",
  "/account/permits": "Permits",
  "/account/details": "Profile",
};

function MobileTabBar({ isActive }: { isActive: (href: string) => boolean }) {
  const reduced = useReducedMotion();
  return (
    <nav
      aria-label="Account sections"
      className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(0.5rem+env(safe-area-inset-bottom))] lg:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-5 gap-1 rounded-[1.75rem] border border-[var(--ink-hairline)] bg-paper/85 p-1.5 shadow-[0_12px_40px_-12px_rgb(46_42_36/0.35)] backdrop-blur-xl backdrop-saturate-150">
        {ACCOUNT_LINKS.map((link) => {
          const active = isActive(link.href);
          return (
            <li key={link.href}>
              <Link
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative isolate flex min-h-14 flex-col items-center justify-center gap-1 rounded-[1.375rem] text-12 transition-colors duration-[var(--dur-micro)] active:scale-[0.96]",
                  active ? "text-night-text" : "text-ink-soft",
                )}
              >
                {active ? (
                  <motion.span
                    layoutId="account-tab"
                    aria-hidden="true"
                    className="absolute inset-0 -z-10 rounded-[1.375rem] bg-ink"
                    transition={
                      reduced
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 520, damping: 40 }
                    }
                  />
                ) : null}
                <Icon name={link.icon} />
                <span className="leading-none">{TAB_LABEL[link.href]}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function MobileSignOut() {
  return (
    <form
      action={signOutAction}
      className="mt-16 border-t border-[var(--ink-hairline)] pt-6 lg:hidden"
    >
      <button
        type="submit"
        className="inline-flex min-h-11 items-center gap-3 text-16 text-ink-soft hover:text-ink"
      >
        <Icon name="exit" />
        Sign out
      </button>
    </form>
  );
}

function Icon({ name }: { name: string }) {
  const paths: Record<string, React.ReactNode> = {
    home: <path d="M4 10.5 12 4l8 6.5V20h-5.5v-6h-5v6H4z" />,
    ticket: (
      <path d="M4 7.5h16v3a2 2 0 0 0 0 3v3H4v-3a2 2 0 0 0 0-3zM14 7.5v9" />
    ),
    route: (
      <>
        <circle cx="6" cy="18" r="2" />
        <circle cx="18" cy="6" r="2" />
        <path d="M8 18h7.5a3.5 3.5 0 0 0 0-7h-7a3.5 3.5 0 0 1 0-7H16" />
      </>
    ),
    stamp: (
      <path d="M9 4h6l-1 7h3.5a1.5 1.5 0 0 1 1.5 1.5V16H5v-3.5A1.5 1.5 0 0 1 6.5 11H10zM5 20h14" />
    ),
    person: (
      <>
        <circle cx="12" cy="8" r="3.5" />
        <path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6" />
      </>
    ),
    exit: <path d="M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10" />,
  };
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-[18px] shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}
