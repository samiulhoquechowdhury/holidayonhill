"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./icons";
import { cn } from "@/lib/cn";

/**
 * The office's primary navigation.
 *
 * ## Why a sidebar rather than the horizontal bar it replaced
 *
 * The old nav was a row of links across the top. It cost a band of vertical
 * space on every screen, it had nowhere to grow — five items already crowded
 * the header beside the account controls — and it could not show where you
 * were without the links reflowing. A sidebar grows downward, which is the
 * axis with room, and leaves the top band for the page's own context rather
 * than the product's.
 *
 * ## Why the sections are these sections
 *
 * Grouped by **what the person is doing**, not by what table the data is in:
 *
 * - **Today** — things with a customer waiting at the other end. Bookings,
 *   itineraries, enquiries. This is where an operator starts the morning, so
 *   it is at the top and needs no disclosure.
 * - **Catalogue** — what the business sells. The five that change most often
 *   are listed directly; the long tail (cafés, FAQs, policies, journal,
 *   destinations) sits behind "All content" rather than making this list
 *   fifteen items long.
 * - **Fleet** — the vehicles. Its own section and not a catalogue entry,
 *   because a vehicle is not something a traveller browses and buys; it is
 *   capacity the office assigns. Different job, different group.
 * - **Planner** — the data the trip planner composes from. Edited rarely and
 *   by someone who knows what a day template is, so it is last.
 * - **People** — accounts and roles. Administrators only.
 *
 * ## Active means a section, not an exact URL
 *
 * `/admin/content/tours` lights up "Tours". Matching the href exactly would
 * leave every detail page looking as though it belonged nowhere. `/admin` is
 * matched exactly, because a prefix match on it would mark it active
 * everywhere.
 */

type NavItem = {
  href: string;
  label: string;
  icon: IconName;
  /** Admin-only. Hidden from staff rather than shown and refused. */
  adminOnly?: boolean;
};

type NavSection = {
  heading: string | null;
  items: NavItem[];
  adminOnly?: boolean;
};

const SECTIONS: NavSection[] = [
  {
    heading: null,
    items: [{ href: "/admin", label: "Overview", icon: "gauge" }],
  },
  {
    heading: "Today",
    items: [
      { href: "/admin/bookings", label: "Bookings", icon: "receipt" },
      { href: "/admin/trips", label: "Itineraries", icon: "route" },
      { href: "/admin/enquiries", label: "Client enquiries", icon: "inbox" },
    ],
  },
  {
    heading: "Catalogue",
    adminOnly: true,
    items: [
      { href: "/admin/content/tours", label: "Tours", icon: "compass" },
      { href: "/admin/content/homestays", label: "Homestays", icon: "bed" },
      {
        href: "/admin/content/motorcycle-tours",
        label: "Expeditions",
        icon: "bike",
      },
      { href: "/admin/content/events", label: "Events", icon: "ticket" },
      { href: "/admin/content/activities", label: "Activities", icon: "sun" },
      { href: "/admin/content", label: "All content", icon: "layers" },
    ],
  },
  {
    heading: "Fleet",
    adminOnly: true,
    items: [
      { href: "/admin/content/vehicles", label: "Vehicles", icon: "car" },
    ],
  },
  {
    /*
     * The second brand. Its own section rather than rows inside Today and
     * Catalogue, because somebody working BeepDrive is working BeepDrive —
     * the hires and the fleet behind them are one job, and scattering them
     * between the trip screens means two searches to answer one question.
     *
     * The rentals screen is staff-visible (they hand the keys over); the
     * fleet behind it is `adminOnly` like the rest of the catalogue, so the
     * section itself is not marked and each row carries its own rule.
     */
    heading: "BeepDrive",
    items: [
      { href: "/admin/rentals", label: "Rentals", icon: "receipt" },
      {
        href: "/admin/rentals/availability",
        label: "Availability",
        icon: "calendar",
      },
      {
        href: "/admin/content/rental-bikes",
        label: "Fleet",
        icon: "bike",
        adminOnly: true,
      },
    ],
  },
  {
    heading: "Planner",
    adminOnly: true,
    items: [
      {
        href: "/admin/content/day-templates",
        label: "Day templates",
        icon: "calendar",
      },
      { href: "/admin/content/place-options", label: "Places", icon: "map" },
      { href: "/admin/content/routes", label: "Routes", icon: "route" },
    ],
  },
  {
    heading: "People",
    adminOnly: true,
    items: [
      { href: "/admin/users", label: "Accounts", icon: "users" },
      /*
       * Hidden from staff because the log is a record *of* them. The hiding
       * is tidiness; the API refuses the endpoint to a staff account, which
       * is the actual control — a nav item nobody can see protects nothing.
       */
      { href: "/admin/audit", label: "Activity log", icon: "eye" },
    ],
  },
];

export function SideNav({ role }: { role: "staff" | "admin" }) {
  const pathname = usePathname();

  /**
   * Longest match wins.
   *
   * `/admin/content` is a prefix of `/admin/content/tours`, so a plain
   * `startsWith` would light up both "Tours" and "All content" at once.
   * Resolving the single best match first means exactly one item is ever
   * marked, which is the whole point of marking it.
   */
  const visible = SECTIONS.filter((s) => role === "admin" || !s.adminOnly).map(
    (s) => ({
      ...s,
      items: s.items.filter((i) => role === "admin" || !i.adminOnly),
    }),
  );

  const candidates = visible.flatMap((s) => s.items.map((i) => i.href));
  const activeHref = candidates
    .filter((href) =>
      href === "/admin" ? pathname === "/admin" : pathname.startsWith(href),
    )
    .sort((a, b) => b.length - a.length)[0];

  return (
    <nav aria-label="Office sections" className="p-3">
      {visible.map((section) => (
        <div key={section.heading ?? "top"} className="mb-5 last:mb-0">
          {section.heading ? (
            <h2 className="u-label px-3 pb-2 text-[11px] tracking-[0.1em] text-[var(--office-faint)]">
              {section.heading}
            </h2>
          ) : null}

          <ul className="flex flex-col gap-0.5">
            {section.items.map((item) => {
              const active = item.href === activeHref;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group relative flex min-h-9 items-center gap-2.5 rounded-md px-3 text-14 transition-colors duration-150",
                      active
                        ? "bg-[var(--office-sunken)] font-medium text-[var(--office-text)]"
                        : "text-[var(--office-muted)] hover:bg-[var(--office-sunken)] hover:text-[var(--office-text)]",
                    )}
                  >
                    {/*
                      A bar on the leading edge as well as the background.
                      Background alone is a weak signal at these contrasts,
                      and relying on it would convey state by colour only —
                      the bar is a shape, so it survives a greyscale print
                      and a colour-vision difference.
                    */}
                    <span
                      aria-hidden="true"
                      className={cn(
                        "absolute top-1/2 left-0 h-5 w-0.5 -translate-y-1/2 rounded-full transition-opacity",
                        active
                          ? "bg-[var(--office-accent)] opacity-100"
                          : "opacity-0",
                      )}
                    />
                    <Icon
                      name={item.icon}
                      size={18}
                      className={
                        active
                          ? "text-[var(--office-accent)]"
                          : "text-[var(--office-faint)] group-hover:text-[var(--office-muted)]"
                      }
                    />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
