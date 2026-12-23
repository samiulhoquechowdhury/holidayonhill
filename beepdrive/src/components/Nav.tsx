"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo, NAV } from "@/components/Chrome";
import { site, hasRealPhone, phoneHref, whatsappHref } from "@/config/site";

/**
 * Floating smoked-glass pills, over the page rather than above it.
 *
 * ## The height is a fixed fact
 *
 * The header is `h-20` (pills `h-12` inside `pt-4`), and the homepage hero
 * pulls up by exactly that (`-mt-20`) so the pills sit on the photograph.
 * Change one, change the other.
 *
 * ## The glass firms up as you scroll
 *
 * At the top of a page the pills are mostly transparent, so the hero shows
 * through. Past the first 40px they take on more tint and blur, because by
 * then they are floating over text and need to separate from it.
 *
 * ## The phone menu is a whole screen
 *
 * A dropdown of seven links under a 48px button is cramped and easy to
 * mis-tap. A full-screen sheet with big type is the same seven links, with
 * targets a thumb can hit.
 */
export function Nav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  const isHere = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  const pill = [
    "flex h-12 items-center rounded-full border transition-[background-color,border-color,backdrop-filter] duration-[var(--t-med)] backdrop-blur-xl backdrop-saturate-150",
    scrolled || open
      ? "border-line-strong bg-night/75"
      : "border-bone/10 bg-night/25",
  ].join(" ");

  return (
    <header className="pointer-events-none sticky top-0 z-50 h-20 px-3 pt-4 sm:px-6">
      <div className="pointer-events-auto relative mx-auto flex max-w-[90rem] items-center gap-2">
        <Link
          href="/"
          className={`${pill} press text-bone hover:border-line-strong gap-2.5 pr-5 pl-1.5`}
        >
          <Logo size={38} />
          <span className="leading-none">
            <span className="text-15 block font-[family-name:var(--font-display)] font-semibold tracking-[-0.03em]">
              Beep<span className="text-[var(--color-beep)]">Drive</span>
            </span>
            <span className="text-bone/55 mt-0.5 block text-[0.6rem] font-medium tracking-[0.22em] uppercase">
              Self drive
            </span>
          </span>
          <span className="sr-only">— {site.tagline}</span>
        </Link>

        <nav
          aria-label="Main"
          className={`${pill} hidden gap-0.5 px-1.5 lg:flex`}
        >
          {NAV.map((item) => (
            <NavLink key={item.href} href={item.href} here={isHere(item.href)}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {hasRealPhone ? (
            <>
              <a
                href={whatsappHref}
                aria-label={`Message ${site.name} on WhatsApp`}
                className={`${pill} press text-bone hidden w-12 justify-center hover:text-[var(--color-beep)] sm:flex`}
              >
                <WhatsAppIcon />
              </a>
              <a
                href={phoneHref}
                className={`${pill} press text-bone hidden gap-2 px-5 text-14 font-medium hover:text-[var(--color-beep)] md:flex`}
              >
                <PhoneIcon />
                Call us
              </a>
            </>
          ) : null}

          <Link
            href="/fleet"
            className="press hover:bg-bone flex h-12 items-center rounded-full bg-[var(--color-beep)] px-5 text-14 font-semibold text-night shadow-[0_0_30px_-6px_var(--color-beep)]"
          >
            Book now
          </Link>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="nav-panel"
            aria-label={open ? "Close the menu" : "Open the menu"}
            className={`${pill} press text-bone w-12 justify-center lg:hidden`}
          >
            <BurgerIcon open={open} />
          </button>
        </div>
      </div>

      {/* The phone sheet. */}
      <div
        id="nav-panel"
        className={[
          "pointer-events-auto fixed inset-0 -z-10 flex flex-col bg-night/95 px-6 pt-28 pb-10 backdrop-blur-2xl transition-[opacity,visibility] duration-[var(--t-med)] lg:hidden",
          open ? "visible opacity-100" : "invisible opacity-0",
        ].join(" ")}
      >
        <nav aria-label="Main, expanded" className="grid">
          {[{ href: "/", label: "Home" }, ...NAV].map((item, i) => {
            const here = isHere(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={here ? "page" : undefined}
                tabIndex={open ? undefined : -1}
                className={[
                  "display border-line flex items-baseline justify-between border-b py-4 text-[2.4rem] transition-[transform,opacity,color] duration-[var(--t-slow)] ease-[var(--ease-out)]",
                  here ? "text-[var(--color-beep)]" : "text-bone",
                  open
                    ? "translate-y-0 opacity-100"
                    : "translate-y-6 opacity-0",
                ].join(" ")}
                style={{ transitionDelay: open ? `${80 + i * 45}ms` : "0ms" }}
              >
                {item.label}
                <span className="tnum text-14 font-normal tracking-normal text-ink-faint">
                  {String(i + 1).padStart(2, "0")}
                </span>
              </Link>
            );
          })}
        </nav>
        {hasRealPhone ? (
          <div className="mt-auto grid gap-3 sm:grid-cols-2">
            <a
              href={phoneHref}
              tabIndex={open ? undefined : -1}
              className="border-line-strong flex h-14 items-center justify-center gap-2 rounded-full border text-16 font-medium"
            >
              <PhoneIcon />
              {site.contact.phone}
            </a>
            <a
              href={whatsappHref}
              tabIndex={open ? undefined : -1}
              className="flex h-14 items-center justify-center gap-2 rounded-full bg-[var(--color-beep)] text-16 font-semibold text-night"
            >
              <WhatsAppIcon />
              WhatsApp us
            </a>
          </div>
        ) : null}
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
        "flex h-9 items-center rounded-full px-4 text-14 transition-colors duration-[var(--t-med)]",
        here
          ? "bg-bone font-medium text-night"
          : "text-bone/75 hover:bg-bone/10 hover:text-bone",
      ].join(" ")}
    >
      {children}
    </Link>
  );
}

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
