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
 * On a wide screen the left half is the brand, in the site's night palette,
 * saying plainly what an account is for. It is text, not a photograph: a
 * sign-in page is not where a picture of somewhere earns its keep, and a
 * stock one would be a picture of somewhere else. Below `lg` it is dropped
 * and the form has the screen to itself.
 */
export default function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="grid min-h-[100svh] gap-3 p-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <aside className="relative hidden flex-col justify-between overflow-hidden rounded-[var(--radius-frame)] bg-night p-12 text-night-text lg:flex xl:p-16">
        <div className="self-start">
          <Logo tone="paper" surface="plate" />
        </div>

        <div>
          <p className="u-label text-night-text-soft">Your account</p>
          <p className="mt-6 font-display text-[clamp(2.75rem,4.6vw,4.5rem)] leading-[0.98] tracking-[-0.02em] text-balance">
            The Northeast, <span className="u-accent">kept in one place.</span>
          </p>
          <ul className="mt-10 grid max-w-md gap-4 text-16 text-night-text-soft">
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

        <p className="u-label text-night-text-soft">
          Guwahati · Northeast India
        </p>

        {/* A faint ring, for depth; decoration only. */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-40 -bottom-40 size-[34rem] rounded-full border border-[rgb(255_255_255/0.06)]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -bottom-20 size-[22rem] rounded-full border border-[rgb(255_255_255/0.06)]"
        />
      </aside>

      <div className="flex flex-col px-2 sm:px-6">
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

        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-[26rem]">{children}</div>
        </div>
      </div>
    </div>
  );
}
