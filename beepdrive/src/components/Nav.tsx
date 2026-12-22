"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo, NAV } from "@/components/Chrome";
import { site, hasRealPhone, phoneHref, whatsappHref } from "@/config/site";

/**
 * The navigation: separate floating pills rather than one bar.
 *
 * ## Why the height is fixed
 *
 * On the homepage the hero slides up underneath the nav, so the nav sits on
 * the photograph the way it does on the site this layout follows. That
 * needs the hero to know exactly how tall the nav is. Every pill here is
 * `h-12` and the header is `h-16` with `pt-4` — fixed classes, not a height
 * that falls out of the content — so `--nav-h` in globals.css is a fact
 * rather than a guess that drifts the first time somebody changes a font.
 *
 * ## Why it is a client component
 *
 * Marking the current page, and the phone menu. A nav that never says where
 * you are is the commonest reason a site feels unfinished, and
 * `aria-current` answers the same question for a screen reader.
 *
 * ## Why the contact pills may be missing
 *
 * `hasRealPhone` gates them; today the number is a placeholder. See the note
 * in `config/site.ts`.
 */
export function Nav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  /* Close on navigation, or the panel sits over the page it just opened. */
  useEffect(() => setOpen(false), [pathname]);

  /* Escape closes it: a menu that traps you is a menu people stop opening. */
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const isHere = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  const pill =
    "float-card flex h-12 items-center rounded-[var(--radius-pill)] bg-paper";

  return (
    <header className="pointer-events-none sticky top-0 z-50 h-16 px-3 pt-4 sm:px-7">
      <div className="pointer-events-auto relative mx-auto flex max-w-[86rem] items-center gap-2">
        {/* The menu control comes first, as in the reference, but only where
            the links themselves do not fit. */}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="nav-panel"
          aria-label={open ? "Close the menu" : "Open the menu"}
          className={`${pill} press hover:bg-sunken w-12 justify-center text-ink lg:hidden`}
        >
          <BurgerIcon open={open} />
        </button>

        {/* Mark */}
        <Link
          href="/"
          className={`${pill} press hover:bg-sunken gap-2.5 pr-5 pl-1.5`}
        >
          <Logo size={38} />
          <span className="leading-none">
            <span className="text-15 block font-[family-name:var(--font-display)] font-semibold tracking-[-0.03em]">
              BeepDrive
            </span>
            <span className="mt-0.5 block text-[0.6rem] font-medium tracking-[0.22em] text-ink-faint uppercase">
              Self drive
            </span>
          </span>
          <span className="sr-only">— {site.tagline}</span>
        </Link>

        {/* Links */}
        <nav
          aria-label="Main"
          className={`${pill} hidden gap-0.5 px-1.5 lg:flex`}
        >
          <NavLink href="/" here={pathname === "/"}>
            Home
          </NavLink>
          {NAV.map((item) => (
            <NavLink key={item.href} href={item.href} here={isHere(item.href)}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Actions */}
        <div className="ml-auto flex items-center gap-2">
          {hasRealPhone ? (
            <>
              <a
                href={whatsappHref}
                aria-label={`Message ${site.name} on WhatsApp`}
                className={`${pill} press hover:bg-sunken hidden w-12 justify-center text-ink sm:flex`}
              >
                <WhatsAppIcon />
              </a>
              <a
                href={phoneHref}
                className="float-card press hidden h-12 items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--color-sky)] px-5 text-14 font-medium text-ink hover:brightness-95 md:flex"
              >
                <PhoneIcon />
                Call us
              </a>
            </>
          ) : null}

          <Link
            href="/fleet"
            className={`${pill} press hover:bg-sunken px-5 text-14 font-semibold text-ink`}
          >
            Book now
          </Link>
        </div>

        {/*
          The phone panel. Absolute, so opening it covers the page instead of
          shoving it down; `0fr → 1fr` animates to a height nobody measured.
        */}
        <div
          id="nav-panel"
          className={[
            "absolute inset-x-0 top-full grid overflow-hidden transition-all duration-[var(--t-med)] ease-[var(--ease-out)] lg:hidden",
            open
              ? "visible mt-2 grid-rows-[1fr] opacity-100"
              : "invisible mt-0 grid-rows-[0fr] opacity-0",
          ].join(" ")}
        >
          <div className="min-h-0">
            <nav
              aria-label="Main, expanded"
              className="float-card grid gap-0.5 rounded-[var(--radius-slab)] bg-paper p-2"
            >
              {[{ href: "/", label: "Home" }, ...NAV].map((item) => {
                const here =
                  item.href === "/" ? pathname === "/" : isHere(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={here ? "page" : undefined}
                    tabIndex={open ? undefined : -1}
                    className={[
                      "text-15 rounded-[var(--radius-input)] px-4 py-3 font-medium transition-colors duration-[var(--t-med)]",
                      here ? "bg-ink text-paper" : "hover:bg-sunken text-ink",
                    ].join(" ")}
                  >
                    {item.label}
                  </Link>
                );
              })}
              {hasRealPhone ? (
                <a
                  href={phoneHref}
                  tabIndex={open ? undefined : -1}
                  className="text-15 mt-1 flex items-center gap-2 rounded-[var(--radius-input)] bg-[var(--color-sky)] px-4 py-3 font-medium"
                >
                  <PhoneIcon />
                  {site.contact.phone}
                </a>
              ) : null}
            </nav>
          </div>
        </div>
      </div>
    </header>
  );
}

function NavLink({
  href,
  here,
  children,
}: {
  href: string;
  here: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={here ? "page" : undefined}
      className={[
        "flex h-9 items-center rounded-[var(--radius-pill)] px-4 text-14 transition-colors duration-[var(--t-med)]",
        here
          ? "bg-ink font-medium text-paper"
          : "hover:bg-sunken text-ink-soft hover:text-ink",
      ].join(" ")}
    >
      {children}
    </Link>
  );
}

/* Inline icons: three do not justify a dependency. All are decorative —
 * each sits beside a label or carries an aria-label on its control. */

function PhoneIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z" />
    </svg>
  );
}

function WhatsAppIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-5"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 2a10 10 0 0 0-8.6 15l-1.3 4.7 4.8-1.3A10 10 0 1 0 12 2Zm0 1.8a8.2 8.2 0 1 1-4.2 15.2l-.3-.2-2.8.8.8-2.8-.2-.3A8.2 8.2 0 0 1 12 3.8Zm-3 4c-.2 0-.5.1-.7.4-.3.3-.9.9-.9 2.1s.9 2.4 1 2.6c.1.2 1.7 2.7 4.2 3.7 2 .8 2.4.6 2.9.6.5 0 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.5-.3-1.6-.8c-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-2-1.2 7.5 7.5 0 0 1-1.3-1.7c-.2-.2 0-.4.1-.5l.4-.5.2-.4v-.4l-.8-1.9c-.2-.4-.4-.4-.6-.4H9Z" />
    </svg>
  );
}

/** Two bars that rotate into a cross: one control changing state. */
function BurgerIcon({ open }: { open: boolean }) {
  const bar =
    "absolute h-[1.5px] w-4 bg-current transition-transform duration-[var(--t-med)] ease-[var(--ease-out)]";
  return (
    <span
      className="relative flex size-4 items-center justify-center"
      aria-hidden="true"
    >
      <span
        className={`${bar} ${open ? "rotate-45" : "-translate-y-[3.5px]"}`}
      />
      <span
        className={`${bar} ${open ? "-rotate-45" : "translate-y-[3.5px]"}`}
      />
    </span>
  );
}
