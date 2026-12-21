import Link from "next/link";
import Image from "next/image";
import { site } from "@/config/site";
import logo from "@/../public/beepdrive-logo.png";

/**
 * The logo.
 *
 * The artwork is a square roundel with the words inside it, which is legible
 * as a mark and illegible as text at the 36px a header gives it. So the mark
 * is drawn at a size where the scooter reads, and the name is set beside it —
 * the same lockup the roundel uses, just at a size somebody can actually use.
 *
 * Imported as a static asset rather than written as a `/` path, so Next
 * knows its dimensions at build time and the header does not shift as it
 * loads.
 */
export function Logo({ size = 36 }: { size?: number }) {
  return (
    <Image
      src={logo}
      alt=""
      width={size}
      height={size}
      priority
      className="rounded-full"
    />
  );
}

/**
 * The name, set.
 *
 * Used beside the mark, and on the dark panel where the artwork's own black
 * square would disappear into the background.
 */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-baseline gap-0.5 font-semibold tracking-[-0.03em] ${className}`}
    >
      Beep
      <span className="text-[var(--color-beep-ink)]">Drive</span>
    </span>
  );
}

const NAV = [
  { href: "/fleet", label: "Fleet" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/places", label: "Where to go" },
  { href: "/terms", label: "Terms" },
  { href: "/contact", label: "Contact" },
];

export function Header() {
  return (
    <header className="border-line sticky top-0 z-40 border-b bg-paper/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-6 px-5 py-3.5">
        <Link href="/" className="flex items-center gap-2.5 text-18">
          <Logo />
          <Wordmark />
          <span className="sr-only">— {site.tagline}</span>
        </Link>

        <nav
          aria-label="Main"
          className="ml-auto hidden items-center gap-6 md:flex"
        >
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-14 text-ink-soft underline-offset-4 transition-colors hover:text-ink hover:underline"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <Link
          href="/fleet"
          className="ml-auto rounded-[var(--radius-input)] bg-ink px-4 py-2 text-14 font-medium text-paper transition-opacity hover:opacity-90 md:ml-0"
        >
          Book a bike
        </Link>
      </div>

      {/*
        The nav collapses to a scrolling row on a phone rather than into a
        burger. There are five links; a menu that has to be opened to reveal
        five links is a tap somebody makes for no reason.
      */}
      <nav
        aria-label="Main, compact"
        className="border-line flex gap-5 overflow-x-auto border-t px-5 py-2 md:hidden"
      >
        {NAV.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="text-13 whitespace-nowrap text-ink-soft"
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="border-line mt-20 border-t bg-shell">
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="flex items-center gap-2.5 text-18">
            <Logo size={40} />
            <Wordmark />
          </p>
          <p className="mt-3 text-14 text-ink-soft">{site.tagline}.</p>
        </div>

        <div>
          <h2 className="text-12 font-medium tracking-[0.08em] text-ink-faint uppercase">
            Hiring
          </h2>
          <ul className="mt-3 grid gap-2 text-14">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="text-ink-soft underline-offset-4 hover:text-ink hover:underline"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="text-12 font-medium tracking-[0.08em] text-ink-faint uppercase">
            Get in touch
          </h2>
          <ul className="mt-3 grid gap-2 text-14 text-ink-soft">
            <li>
              <a
                href={`tel:${site.contact.phone.replace(/\s/g, "")}`}
                className="hover:text-ink"
              >
                {site.contact.phone}
              </a>
            </li>
            <li>
              <a
                href={`mailto:${site.contact.email}`}
                className="hover:text-ink"
              >
                {site.contact.email}
              </a>
            </li>
            <li>{site.contact.address}</li>
          </ul>
        </div>

        <div>
          <h2 className="text-12 font-medium tracking-[0.08em] text-ink-faint uppercase">
            Also ours
          </h2>
          <p className="mt-3 text-14 text-ink-soft">
            Planning a trip rather than hiring a bike?{" "}
            <a
              href="https://holidayonhill.com"
              className="underline underline-offset-4 hover:text-ink"
            >
              Holiday on Hill
            </a>{" "}
            runs guided tours and homestays across the Northeast.
          </p>
        </div>
      </div>

      <div className="border-line border-t">
        <p className="mx-auto max-w-6xl px-5 py-5 text-12 text-ink-faint">
          © {new Date().getFullYear()} {site.name}. {site.city}, {site.state}.
        </p>
      </div>
    </footer>
  );
}
