import type { Metadata } from "next";
import Link from "next/link";
import { requireOfficePage } from "@/lib/office-session";
import { signOutAction } from "@/app/(account)/auth-actions";
import { SideNav } from "@/components/admin/SideNav";
import { Icon } from "@/components/admin/icons";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: "Office",
  robots: { index: false, follow: false, nocache: true },
};

/**
 * The office, and the gate in front of it.
 *
 * ## The guard is here and not in middleware
 *
 * The session has to be resolved against Postgres — the role is read from the
 * user row so a demotion takes effect at once rather than at the next sign-in
 * — and middleware runs on the edge runtime, which has no database
 * connection. A middleware guard would have to trust the cookie's contents,
 * which is the thing an attacker controls. This layout is a server component
 * on the Node runtime, so it can do the real check.
 *
 * ## Who gets in
 *
 * `staff` and `admin`, decided by `requireOfficePage`. This used to be one
 * shared password from `ADMIN_PASSWORD`, which could not say who was holding
 * it — and the audit log now has to name a person, because staff can change
 * prices and record payments.
 *
 * ## Why this is `(guarded)` and not `admin/layout.tsx`
 *
 * It was the latter first, and that was a redirect loop: a layout at
 * `app/admin/` wraps *everything* under `/admin`, including the sign-in route
 * it redirected to. The route group fixes it without changing a single URL —
 * parentheses contribute nothing to the path. **Anything new that must be
 * protected goes inside this folder.** A page added at `app/admin/whatever/`
 * would be as public as the home page and would look identical in the
 * browser until somebody noticed.
 *
 * ## The layout
 *
 * A fixed sidebar beside a scrolling column. The sidebar owns product
 * navigation; the top bar owns the account and the way back to the site. On a
 * phone the sidebar becomes a disclosure above the content, because a
 * 240-pixel rail on a 375-pixel screen leaves nothing for the table.
 *
 * It deliberately does not use `SectionShell`, `PageHero` or the marketing
 * type scale. This is a tool, not a page: denser, plainer, and visually
 * unlike the site so nobody mistakes a screenshot of one for the other.
 */
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  /* Redirects on its own if there is no office session. Never returns null. */
  const user = await requireOfficePage();

  return (
    <div className="office min-h-dvh">
      {/*
        Hides the fallback submit buttons beside auto-submitting selects.
        Inline and before the controls so it applies on first paint rather
        than flashing a button that is about to disappear.

        A stylesheet cannot express "only when script runs", and `<noscript>`
        is the wrong way round — it would leave the button in the
        accessibility tree whenever script *is* available. See `SubmitSelect`.
      */}
      <script
        dangerouslySetInnerHTML={{
          __html:
            "document.documentElement.insertAdjacentHTML('beforeend'," +
            "'<style>.office .js-hide{display:none}</style>')",
        }}
      />

      <div className="lg:grid lg:grid-cols-[var(--office-sidebar)_minmax(0,1fr)]">
        {/* --- Sidebar ------------------------------------------------- */}
        <div className="border-b border-[var(--office-line)] bg-[var(--office-surface)] lg:sticky lg:top-0 lg:h-dvh lg:self-start lg:overflow-y-auto lg:border-r lg:border-b-0">
          <div className="flex items-center justify-between gap-3 px-5 py-4 lg:py-5">
            <Link
              href="/admin"
              className="flex items-baseline gap-2 text-14 font-medium text-[var(--office-text)]"
            >
              {site.name}
              <span className="u-label text-[11px] text-[var(--office-faint)]">
                office
              </span>
            </Link>
          </div>

          {/*
            `<details>` rather than a React toggle: the mobile menu works
            before hydration, needs no state, and the browser owns the
            expanded/collapsed semantics.

            It ships **open**, so it is correct with no JavaScript at all and
            on every width. The script immediately after it collapses it on a
            narrow screen. Two earlier attempts failed: `lg:open` is not a
            variant, and forcing `display:block` on the nav does not beat the
            `::details-content` hiding a closed `<details>` applies — that one
            rendered the desktop sidebar at zero height.
          */}
          <details className="group nav-disclosure" open>
            <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-2 text-14 text-[var(--office-muted)] lg:hidden">
              Menu
              <Icon
                name="chevron"
                size={16}
                className="rotate-90 transition-transform group-open:-rotate-90"
              />
            </summary>
            <SideNav role={user.role} />
          </details>

          {/*
            Placed after the element it acts on, so the node exists when this
            runs — and before paint, so a phone never flashes the full menu
            open and then closes it.
          */}
          <script
            dangerouslySetInnerHTML={{
              __html:
                "if(matchMedia('(max-width:1023px)').matches){" +
                "var d=document.currentScript.previousElementSibling;" +
                "if(d&&d.tagName==='DETAILS')d.open=false;}",
            }}
          />
        </div>

        {/* --- Main column --------------------------------------------- */}
        <div className="flex min-h-dvh flex-col">
          <header className="sticky top-0 z-10 border-b border-[var(--office-line)] bg-[var(--office-surface)]/95 backdrop-blur">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-5 py-3 lg:px-8">
              <div className="ml-auto flex items-center gap-4">
                {/*
                  Who is signed in. With a shared password there was nothing
                  to show here; now that every change is attributed, an
                  operator should be able to see which account they are
                  acting as before they change a price.
                */}
                <span className="text-13 flex items-center gap-2 text-[var(--office-muted)]">
                  <span className="grid size-7 place-items-center rounded-full bg-[var(--office-sunken)] text-[11px] font-medium text-[var(--office-text)]">
                    {initials(user.name ?? user.email)}
                  </span>
                  <span className="hidden sm:inline">
                    {user.name ?? user.email}
                  </span>
                  <span className="u-label rounded-full bg-[var(--office-sunken)] px-2 py-0.5 text-[10px] text-[var(--office-muted)]">
                    {user.role}
                  </span>
                </span>

                <Link
                  href="/"
                  className="text-13 flex min-h-8 items-center gap-1.5 rounded-md px-2 text-[var(--office-muted)] transition-colors hover:text-[var(--office-text)]"
                >
                  <Icon name="external" size={16} />
                  <span className="hidden sm:inline">View site</span>
                </Link>

                <form action={signOutAction}>
                  <button
                    type="submit"
                    className="text-13 flex min-h-8 cursor-pointer items-center gap-1.5 rounded-md border border-[var(--office-line-strong)] px-2.5 text-[var(--office-muted)] transition-colors hover:border-[var(--office-text)] hover:text-[var(--office-text)]"
                  >
                    <Icon name="logout" size={16} />
                    <span className="hidden sm:inline">Sign out</span>
                  </button>
                </form>
              </div>
            </div>
          </header>

          {/*
            A div, not a `<main>`. The root layout already renders
            `<main id="main">` around every route, and nesting a second one is
            invalid HTML and gives a screen reader two landmarks called
            "main". See `ChromeGate`.
          */}
          <div className="flex-1 px-5 py-7 lg:px-8 lg:py-9">
            <div className="mx-auto max-w-[84rem]">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Two letters for the avatar. Falls back to one for a single-word name. */
function initials(value: string): string {
  const parts = value
    .replace(/@.*/, "")
    .split(/[\s._-]+/)
    .filter(Boolean);
  const letters = parts.slice(0, 2).map((p) => p[0] ?? "");
  return letters.join("").toUpperCase() || "?";
}
