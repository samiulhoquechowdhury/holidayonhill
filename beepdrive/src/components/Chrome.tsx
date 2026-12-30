import type React from "react";
import Link from "next/link";
import Image from "next/image";
import { site, hasRealPhone, phoneHref } from "@/config/site";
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
export function Logo({
  size = 36,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <Image
      src={logo}
      alt=""
      width={size}
      height={size}
      // The lettering is thin lime on black; the default quality smears it.
      quality={95}
      priority
      className={`rounded-full ${className}`}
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

/**
 * The one list of pages.
 *
 * Exported because the floating bar, its phone panel and the footer all
 * render it. Three hand-kept copies is how a site ends up with a link in
 * the footer that the header quietly dropped two months ago.
 */
export const NAV = [
  { href: "/fleet", label: "Fleet" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/places", label: "Where to go" },
  { href: "/terms", label: "Terms" },
  { href: "/contact", label: "Contact" },
];

/**
 * The footer: the name set enormous at the foot of the page, the columns
 * above it, and a row of real searches.
 *
 * "Popular in Guwahati" is a row of real searches — a category of the fleet,
 * or a destination's own entry on the places page — so every one of them
 * lands somewhere with an answer on it.
 */
export function Footer() {
  const popular = [
    { href: "/fleet?kind=scooter", label: "Scooter on rent in Guwahati" },
    { href: "/fleet?kind=cruiser", label: "Royal Enfield on rent in Guwahati" },
    { href: "/fleet?kind=adventure", label: "Adventure bike hire, Guwahati" },
    { href: "/fleet?kind=electric", label: "Electric scooter hire" },
    { href: "/places#shillong", label: "Guwahati to Shillong by bike" },
    { href: "/places#tawang", label: "Tawang bike trip from Guwahati" },
    { href: "/places#kaziranga", label: "Ride to Kaziranga" },
  ];

  return (
    <footer className="border-line relative mt-36 overflow-hidden border-t bg-shell">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[30rem]"
        style={{
          background:
            "radial-gradient(60rem 22rem at 50% 115%, color-mix(in oklab, var(--color-beep) 16%, transparent), transparent 70%)",
        }}
      />
      <div className="relative mx-auto w-full max-w-[90rem] px-5 pt-20 sm:px-10 lg:px-14">
        <div className="grid gap-12 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1.2fr]">
          <div>
            <p className="flex items-center gap-3 text-22">
              <Logo size={46} />
              <span className="font-semibold tracking-[-0.03em]">
                Beep<span className="text-[var(--color-beep-ink)]">Drive</span>
              </span>
            </p>
            <p className="text-15 mt-5 max-w-xs text-ink-soft">
              {site.tagline}. By the day, the week or the month.
            </p>
            <Link
              href="/fleet"
              className="press text-15 mt-7 inline-flex h-12 items-center rounded-full bg-[var(--color-beep)] px-6 font-semibold text-night hover:bg-ink hover:text-paper"
            >
              Book a bike
            </Link>
          </div>

          <FooterColumn title="Hiring">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="text-ink-soft hover:text-ink">
                  {item.label}
                </Link>
              </li>
            ))}
          </FooterColumn>

          <FooterColumn title="Get in touch">
            <li className="text-ink-soft">
              {hasRealPhone ? (
                <a href={phoneHref} className="hover:text-ink">
                  {site.contact.phone}
                </a>
              ) : (
                site.contact.phone
              )}
            </li>
            <li>
              <a
                href={`mailto:${site.contact.email}`}
                className="text-ink-soft hover:text-ink"
              >
                {site.contact.email}
              </a>
            </li>
            <li className="text-ink-soft">{site.contact.address}</li>
          </FooterColumn>

          <FooterColumn title="Also ours">
            <li className="text-ink-soft">
              Planning a trip rather than hiring a bike?{" "}
              <a
                href="https://holidayonhill.com"
                className="text-ink underline underline-offset-4"
              >
                Holiday on Hill
              </a>{" "}
              runs guided tours and homestays across the Northeast.
            </li>
          </FooterColumn>
        </div>

        <div className="border-line mt-16 border-t pt-8">
          <h2 className="text-12 font-medium tracking-[0.14em] text-ink-faint uppercase">
            Popular in Guwahati
          </h2>
          <ul className="mt-4 flex flex-wrap gap-2">
            {popular.map((p) => (
              <li key={p.href}>
                <Link
                  href={p.href}
                  className="press border-line-strong inline-flex rounded-full border px-4 py-2 text-14 text-ink-soft hover:border-[var(--color-beep)] hover:text-ink"
                >
                  {p.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <p
          aria-hidden="true"
          className="display pointer-events-none mt-14 -mb-[0.18em] text-center text-[clamp(4.5rem,21vw,21rem)] leading-[0.8] text-transparent select-none [-webkit-text-stroke:1px_oklch(0.2_0.008_150/0.14)]"
        >
          BeepDrive
        </p>

        <div className="border-line text-13 relative flex flex-wrap items-center justify-between gap-3 border-t py-6 text-ink-faint">
          <p>
            © {new Date().getFullYear()} {site.name}. {site.city}, {site.state}.
          </p>
          <Link href="/credits" className="hover:text-ink">
            Photo credits
          </Link>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <h2 className="text-12 font-medium tracking-[0.14em] text-ink-faint uppercase">
        {title}
      </h2>
      <ul className="text-15 mt-5 grid gap-3">{children}</ul>
    </div>
  );
}
