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
 * The footer: a dark slab with the page's own width, the way the hero is.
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
    <footer className="mx-auto mt-24 w-full max-w-[86rem] px-3 pb-3 sm:px-4">
      <div className="relative overflow-hidden rounded-[var(--radius-slab)] bg-ink px-6 pt-14 pb-8 text-paper sm:px-10">
        <div className="relative grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <p className="flex items-center gap-3 text-22">
              <Logo size={44} />
              <span className="font-semibold tracking-[-0.03em]">
                Beep<span className="text-[var(--color-beep)]">Drive</span>
              </span>
            </p>
            <p className="text-15 mt-4 max-w-xs text-paper/60">
              {site.tagline}. By the day, the week or the month.
            </p>
          </div>

          <FooterColumn title="Hiring">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="text-paper/70 hover:text-paper"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </FooterColumn>

          <FooterColumn title="Get in touch">
            {/* A placeholder number is printed, never linked — see the
                note on `hasRealPhone`. */}
            <li className="text-paper/70">
              {hasRealPhone ? (
                <a href={phoneHref} className="hover:text-paper">
                  {site.contact.phone}
                </a>
              ) : (
                site.contact.phone
              )}
            </li>
            <li>
              <a
                href={`mailto:${site.contact.email}`}
                className="text-paper/70 hover:text-paper"
              >
                {site.contact.email}
              </a>
            </li>
            <li className="text-paper/70">{site.contact.address}</li>
          </FooterColumn>

          <FooterColumn title="Also ours">
            <li className="text-paper/70">
              Planning a trip rather than hiring a bike?{" "}
              <a
                href="https://holidayonhill.com"
                className="text-paper underline underline-offset-4"
              >
                Holiday on Hill
              </a>{" "}
              runs guided tours and homestays across the Northeast.
            </li>
          </FooterColumn>
        </div>

        <div className="relative mt-12 border-t border-paper/10 pt-8">
          <h2 className="text-12 font-medium tracking-[0.1em] text-paper/45 uppercase">
            Popular in Guwahati
          </h2>
          <ul className="mt-4 flex flex-wrap gap-2">
            {popular.map((p) => (
              <li key={p.href}>
                <Link
                  href={p.href}
                  className="press inline-flex rounded-full border border-paper/15 px-4 py-2 text-14 text-paper/75 hover:border-paper/40 hover:text-paper"
                >
                  {p.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* The name, set across the whole slab and nearly invisible. */}
        <p
          aria-hidden="true"
          className="display pointer-events-none mt-10 -mb-[0.2em] text-center text-[clamp(4rem,19vw,17rem)] leading-[0.8] text-paper/[0.06] select-none"
        >
          BeepDrive
        </p>

        <p className="text-13 relative mt-6 text-paper/45">
          © {new Date().getFullYear()} {site.name}. {site.city}, {site.state}.
        </p>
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
      <h2 className="text-12 font-medium tracking-[0.1em] text-paper/45 uppercase">
        {title}
      </h2>
      <ul className="text-15 mt-4 grid gap-2.5">{children}</ul>
    </div>
  );
}
