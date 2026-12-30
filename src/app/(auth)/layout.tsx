import Image from "next/image";
import Link from "next/link";
import { Logo } from "@/components/layout/Logo";

/**
 * The shell for signing in and creating an account.
 *
 * ## Why these two pages get their own shell
 *
 * Signing in is one task with one outcome. The site's header offers eight
 * ways to abandon it and the footer puts a sitemap under the password box,
 * so neither is rendered here — `ChromeGate` hides them on these two paths.
 * What is left is the mark (home) and one "Back to the site" link: the page
 * is a dead end in every direction except finishing or leaving.
 *
 * ## The two halves
 *
 * On a wide screen the left half is a photograph — a traveller above a
 * valley of cloud at sunrise — with the brand and what an account is for set
 * over it, on a shade dark enough to read. Below `lg` it is dropped and the
 * form has the screen to itself.
 *
 * ## One screen, no scrolling
 *
 * The page is exactly the height of the window and does not scroll: the form
 * is short enough to fit, and a sign-in page that scrolls looks unfinished.
 * Only on a window too short for the form does its own column scroll, so
 * nothing is ever cut off.
 *
 * The form hangs from a fixed point near the top rather than being centred.
 * The register form is taller than the sign-in one, so centring moved the
 * tabs and the Google button every time the visitor switched between them.
 */
export default function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="grid h-[100svh] gap-3 overflow-hidden p-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <aside className="relative isolate hidden flex-col overflow-hidden rounded-[var(--radius-frame)] bg-night p-10 text-night-text lg:flex xl:p-14">
        <Image
          src="/images/auth-valley.webp"
          alt=""
          fill
          priority
          sizes="50vw"
          className="-z-10 object-cover object-[30%_center]"
        />
        {/* Shade: light at the top, deep at the foot where the words are. */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgb(20_18_15/0.25)_0%,rgb(20_18_15/0)_28%,rgb(20_18_15/0.15)_48%,rgb(20_18_15/0.7)_72%,rgb(20_18_15/0.9)_100%)]"
        />
        <div className="self-start">
          <Logo tone="paper" surface="plate" />
        </div>

        <div className="mt-auto">
          <p className="u-label text-night-text/80">Your account</p>
          <p className="mt-5 font-display text-[clamp(2.5rem,4.2vw,4.25rem)] leading-[0.98] tracking-[-0.02em] text-balance">
            The Northeast, <span className="u-accent">kept in one place.</span>
          </p>
          <ul className="mt-8 grid max-w-md gap-3 text-16 text-night-text/85">
            {[
              "Every trip you book, with its dates and where it stands.",
              "Your Inner Line Permit applications, and when they clear.",
              "One sign-in for the whole site — no forms filled twice.",
            ].map((line) => (
              <li key={line} className="flex gap-3">
                <span
                  aria-hidden="true"
                  className="mt-2.5 size-1.5 shrink-0 rounded-full bg-[var(--color-ember)]"
                />
                {line}
              </li>
            ))}
          </ul>
        </div>

        <p className="u-label mt-10 text-night-text/70">
          Guwahati · Northeast India
        </p>
      </aside>

      <div
        data-lenis-prevent=""
        className="flex min-h-0 flex-col overflow-y-auto px-2 sm:px-6"
      >
        <div className="flex items-center justify-between py-3">
          <span className="lg:invisible">
            <Logo />
          </span>
          <Link
            href="/"
            className="u-label inline-flex min-h-11 items-center gap-2 text-ink-soft hover:text-ink"
          >
            <span aria-hidden="true">←</span> Back to the site
          </Link>
        </div>

        <div className="flex flex-1 justify-center pt-3 pb-8 sm:pt-[clamp(0.5rem,7svh,4.5rem)]">
          <div className="w-full max-w-[26rem]">{children}</div>
        </div>
      </div>
    </div>
  );
}
