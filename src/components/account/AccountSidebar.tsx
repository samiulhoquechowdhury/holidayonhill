"use client";

import Link from "next/link";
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
      <div className="flex items-center gap-4 rounded-[var(--radius-card)] bg-shell p-4 lg:p-5">
        <span
          aria-hidden="true"
          className="grid size-12 shrink-0 place-items-center rounded-full bg-ink font-display text-22 text-night-text"
        >
          {initial}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-16 text-ink">
            {name || "Traveller"}
          </span>
          <span className="block truncate text-14 text-ink-faint">{email}</span>
        </span>
      </div>

      <nav aria-label="Account" className="mt-4">
        <ul className="-mx-5 flex scrollbar-none gap-2 overflow-x-auto px-5 lg:mx-0 lg:flex-col lg:gap-1 lg:overflow-visible lg:px-0">
          {ACCOUNT_LINKS.map((link) => {
            const active = isActive(link.href);
            return (
              <li key={link.href} className="shrink-0">
                <Link
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 items-center gap-3 rounded-full px-4 text-16 whitespace-nowrap transition-colors duration-[var(--dur-micro)] ease-brand lg:rounded-[var(--radius-input)]",
                    active
                      ? "bg-ink text-night-text"
                      : "border border-[var(--ink-hairline)] text-ink-soft hover:bg-shell hover:text-ink lg:border-transparent",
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
