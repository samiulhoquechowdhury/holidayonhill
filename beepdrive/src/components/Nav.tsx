"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo, Wordmark, NAV } from "@/components/Chrome";
import { site, hasRealPhone, phoneHref, whatsappHref } from "@/config/site";

/**
 * The floating pill bar.
 *
 * ## Why it is a client component when the old header was not
 *
 * Two things need the browser: marking the current page, and the phone
 * menu. Marking the current page is the part worth the kilobytes — a nav
 * that never shows where you are is the single most common reason a site
 * feels unfinished, and `aria-current` is what a screen reader uses to
 * answer the same question.
 *
 * ## Why the contact buttons may not be here
 *
 * `hasRealPhone` gates them. Today the number is a placeholder, so the bar
 * shows the one action that genuinely works — booking. See the note in
 * `config/site.ts`.
 *
 * ## Why a menu on mobile when the old one was a scrolling row
 *
 * The row worked, but it put five links permanently under the hero on the
 * screen with the least room, and the pill shape this design uses has
 * nowhere to put it. A disclosure is one tap, is closed by `Escape`, and
 * returns the space to the thing somebody came for.
 */
export function Nav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  /*
   * Close on navigation. Without this the panel stays open over the page it
   * just sent you to, and on a phone that looks like the tap did nothing.
   */
  useEffect(() => setOpen(false), [pathname]);

  /* Escape closes it — see `escape-routes`; a disclosure that traps you on
   * a phone is a disclosure people learn not to open. */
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

  return (
    <header className="pointer-events-none sticky top-0 z-50 px-3 pt-3 sm:px-5 sm:pt-5">
      <div className="pointer-events-auto relative mx-auto max-w-6xl">
        <div className="float-card border-line/80 flex items-center gap-2 rounded-[var(--radius-pill)] border bg-paper/85 p-1.5 backdrop-blur-xl sm:gap-3">
          {/* Mark */}
          <Link
            href="/"
            className="press flex shrink-0 items-center gap-2 rounded-[var(--radius-pill)] py-1 pr-3 pl-1 text-16 sm:pr-4"
          >
            <Logo size={34} />
            <Wordmark />
            <span className="sr-only">— {site.tagline}</span>
          </Link>

          {/* Links, centred on desktop */}
          <nav
            aria-label="Main"
            className="mx-auto hidden items-center gap-1 lg:flex"
          >
            {NAV.map((item) => {
              const here = isHere(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={here ? "page" : undefined}
                  className={[
                    "relative rounded-[var(--radius-pill)] px-3.5 py-2 text-14 font-medium",
                    "transition-colors duration-[var(--t-med)]",
                    here
                      ? "bg-ink text-paper"
                      : "hover:bg-sunken text-ink-soft hover:text-ink",
                  ].join(" ")}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Actions */}
          <div className="ml-auto flex shrink-0 items-center gap-1.5 lg:ml-0">
            {hasRealPhone ? (
              <>
                <a
                  href={whatsappHref}
                  aria-label={`Message ${site.name} on WhatsApp`}
                  className="press border-line hover:bg-sunken hidden size-10 items-center justify-center rounded-[var(--radius-pill)] border text-ink-soft hover:text-ink sm:inline-flex"
                >
                  <WhatsAppIcon />
                </a>
                <a
                  href={phoneHref}
                  className="press border-line hover:bg-sunken hidden items-center gap-2 rounded-[var(--radius-pill)] border px-4 py-2.5 text-14 font-medium sm:inline-flex"
                >
                  <PhoneIcon />
                  Call us
                </a>
              </>
            ) : null}

            <Link
              href="/fleet"
              className="press inline-flex items-center gap-2 rounded-[var(--radius-pill)] bg-ink px-4 py-2.5 text-14 font-medium text-paper hover:opacity-90 sm:px-5"
            >
              Book now
            </Link>

            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls="nav-panel"
              aria-label={open ? "Close the menu" : "Open the menu"}
              className="press border-line hover:bg-sunken inline-flex size-10 items-center justify-center rounded-[var(--radius-pill)] border text-ink lg:hidden"
            >
              <BurgerIcon open={open} />
            </button>
          </div>
        </div>

        {/*
          The panel. Rendered always and collapsed with grid-template-rows so
          it can animate both ways; `visibility` rather than `display` keeps
          it out of the tab order while closed without killing the
          transition. `0fr → 1fr` is the one way to animate to an unknown
          height without measuring it in script.
        */}
        <div
          id="nav-panel"
          className={[
            /*
             * Absolute, under the bar, so opening it covers the hero
             * rather than shoving the whole page down — an in-flow panel
             * moved everything beneath it on every tap.
             */
            "absolute inset-x-0 top-full grid overflow-hidden transition-all duration-[var(--t-med)] ease-[var(--ease-out)] lg:hidden",
            open
              ? "visible mt-2 grid-rows-[1fr] opacity-100"
              : "invisible mt-0 grid-rows-[0fr] opacity-0",
          ].join(" ")}
        >
          <div className="min-h-0">
            <nav
              aria-label="Main, expanded"
              className="float-card border-line/80 grid gap-0.5 rounded-[var(--radius-slab)] border bg-paper/95 p-2 backdrop-blur-xl"
            >
              {NAV.map((item) => {
                const here = isHere(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={here ? "page" : undefined}
                    tabIndex={open ? undefined : -1}
                    className={[
                      "text-15 rounded-[var(--radius-input)] px-4 py-3 font-medium",
                      "transition-colors duration-[var(--t-med)]",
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
                  className="border-line text-15 mt-1 flex items-center gap-2 rounded-[var(--radius-input)] border px-4 py-3 font-medium"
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

/* --- Icons ------------------------------------------------------------ */
/* Inline rather than from a package: three icons do not justify a
 * dependency, and these ship as part of the markup with nothing to load.
 * All are decorative — every one sits beside a label or an aria-label — so
 * all are hidden from the accessibility tree. */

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

/**
 * The menu control.
 *
 * Two bars that rotate into a cross rather than a swap between two icons,
 * so the control reads as one thing changing state. Pure transform, so it
 * costs nothing and cannot shift the bar around it.
 */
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
