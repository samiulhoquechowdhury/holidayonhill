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
            {/* A placeholder number is printed, never linked — see the
                note on `hasRealPhone`. Tapping a dead `tel:` is a worse
                answer than reading a number that is obviously not set. */}
            <li>
              {hasRealPhone ? (
                <a href={phoneHref} className="hover:text-ink">
                  {site.contact.phone}
                </a>
              ) : (
                <span>{site.contact.phone}</span>
              )}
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
