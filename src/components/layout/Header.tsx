"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CurrencySwitcher } from "@/components/currency/CurrencySwitcher";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from "framer-motion";
import { Logo } from "./Logo";
import { MenuDrawer } from "./MenuDrawer";
import { shortName, useSessionUser } from "@/components/account/useSessionUser";
import { primaryNav } from "@/config/nav";
import { cn } from "@/lib/cn";
import { EASE } from "@/lib/motion";

/**
 * Scrolled sizing, applied to the header element only. Reassigning the two
 * tokens locally means every `top: var(--header-h)` offset elsewhere in the
 * app still resolves against the resting height, so nothing on the page moves
 * when the bar tightens.
 */
const TIGHT_BAR = {
  "--plate-h": "var(--plate-h-tight)",
  "--header-pad": "var(--header-pad-tight)",
} as React.CSSProperties;

/**
 * Site header: one slim paper bar, opaque from the first pixel.
 *
 * The previous version floated three white pills over the page, which solved
 * a real problem — a transparent header cannot put dark navigation over a
 * dark hero — by turning the header into an object. This one solves the same
 * problem by refusing the transparency instead. An opaque bar of the same
 * paper as the rest of the site never has to change colour, never flashes a
 * mid-state, and gets out of the way, which is what the rest of this design
 * is trying to do.
 *
 * Two things respond to the pointer:
 *  - one hairline slides between nav items, springing rather than fading, so
 *    the eye follows a single object instead of watching six labels change;
 *  - each label rolls its own duplicate up from underneath.
 *
 * The trip and menu controls used to take a 3px magnetic pull as well. It is
 * gone deliberately: a control that moves as you aim at it is a control you
 * miss, and the effect stops reading as expensive almost immediately.
 *
 * And two respond to scroll: the bar tightens past 24px, and it lifts away
 * when you scroll down past the first screen, returning the moment you scroll
 * back up. Both stand down under reduced motion.
 */
export function Header({
  contact,
}: {
  /*
   * Only passed through, to `MenuDrawer`. The contact details are editable
   * rows now, and everything from the header down is a client component, so
   * the root layout reads them and they travel as props.
   */
  contact: { email: string; phone: string; whatsapp: string; address: string };
}) {
  const pathname = usePathname();
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);

  const [tight, setTight] = useState(false);
  const [lifted, setLifted] = useState(false);

  const close = useCallback(() => setOpen(false), []);

  /*
   * On the home page, at the top, the header has no paper of its own: the
   * hero's film runs up behind it. The moment the page scrolls — or the menu
   * opens — it takes the paper back.
   */
  const overFilm = pathname === "/" && !tight && !open;

  // Close on navigation.
  useEffect(() => setOpen(false), [pathname]);

  const { scrollY } = useScroll();
  const lastY = useRef(0);

  useMotionValueEvent(scrollY, "change", (y) => {
    setTight(y > 24);

    const delta = y - lastY.current;
    // 6px of slack. Without it, momentum scrolling on a trackpad flips the
    // direction every few frames and the bar flickers.
    if (Math.abs(delta) < 6) return;
    lastY.current = y;
    // Never lift while the drawer is up: the toggle that closes it lives here.
    setLifted(!open && y > 400 && delta > 0);
  });

  // Reopening the drawer must always bring the header back with it.
  useEffect(() => {
    if (open) setLifted(false);
  }, [open]);

  /*
   * Publish the lifted state to the document, so anything pinned beneath the
   * header can close the gap when the header is not there.
   *
   * An attribute on the root rather than a prop or a context: the things that
   * need it are sticky bars several levels down inside server components on
   * unrelated routes, and none of them should have to become client
   * components — or thread a boolean through four layers — to know that the
   * bar above them has gone. See `.u-under-header` in globals.css.
   */
  useEffect(() => {
    const root = document.documentElement;
    if (lifted) root.setAttribute("data-header", "lifted");
    else if (tight) root.setAttribute("data-header", "tight");
    else root.removeAttribute("data-header");
    return () => root.removeAttribute("data-header");
  }, [lifted, tight]);

  return (
    <>
      <motion.header
        data-motion="header"
        data-tight={tight ? "" : undefined}
        animate={{ y: lifted && !reduced ? "-120%" : "0%" }}
        transition={{ duration: 0.45, ease: EASE }}
        style={tight ? TIGHT_BAR : undefined}
        className={cn(
          "fixed inset-x-0 top-0 z-50",
          // The hairline is the only edge the bar has, and it appears only
          // once you have scrolled. At rest the bar and the page are one
          // surface, and a line across the top would be drawing a box around
          // nothing.
          "border-b transition-[background-color,border-color,color] duration-[var(--dur)] ease-brand",
          tight ? "border-b-[var(--ink-hairline)]" : "border-b-transparent",
          overFilm ? "u-header-over-film bg-transparent" : "bg-paper",
        )}
      >
        {/* A soft shade from the top edge, so light chrome stays legible
            over the brightest frame of the film. Fades with the paper. */}
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-x-0 top-0 -z-10 h-[160%] bg-linear-to-b from-[rgb(20_17_13/0.5)] to-transparent",
            "transition-opacity duration-[var(--dur)] ease-brand",
            overFilm ? "opacity-100" : "opacity-0",
          )}
        />
        {/*
         * Flex, not a three-column grid, and the change fixed two real bugs.
         *
         * It was `grid-cols-[1fr_auto_1fr]`, to centre the nav against the
         * viewport rather than against the space left over beside the logo.
         * Two things went wrong with that:
         *
         *  1. **The controls were not on the right below `xl`.** A
         *     `display: none` element is not a grid item at all, so with the
         *     nav hidden there were only two items to place: the mark took
         *     column one and the trip and menu buttons took column *two*,
         *     leaving column three empty. `justify-self-end` then pinned
         *     them to the right of the middle track. At 768px that put them
         *     203px short of the edge and at 390px it left the menu button
         *     sitting in the centre of the bar. It was wrong at every width
         *     from 360 to 1279 — which is to say on every phone and most
         *     laptops.
         *
         *  2. **The nav was never actually centred where it showed.** The
         *     two `1fr` tracks only tie when the things in them do; the
         *     controls are 265px against the mark's 91, so the right track
         *     took its min-content and the nav settled 5px off centre with
         *     16px of clearance to the buttons, against 180px on the other
         *     side. Viewport-centring cannot be balanced while the two
         *     flanks are that different in width — it is geometry, not
         *     tuning.
         *
         * `justify-between` hands the free space out equally, so the nav is
         * centred between its two neighbours rather than against the glass,
         * and the controls sit hard against the right edge at every width. No
         * transform, so it is honest under reduced motion.
         *
         * **`u-container-wide`, not `u-container`.** The header frames the
         * page, so it has to agree with the page's own edge, and the wide
         * column is what the home page, the destination and trip heroes, the
         * jump bars and the planner are all built in. On `u-container` the
         * bar was drawn to the 1180px reading measure instead: at 1440 the
         * mark sat 50px inside the hero it was sitting above, and at 1728
         * it sat 190px inside — the logo indented from the headline beneath
         * it and the menu button indented from the line ending in "2026".
         * A reading measure is for paragraphs; chrome takes the frame.
         */}
        <div className="u-container-wide flex items-center justify-between gap-4 py-[var(--header-pad)] transition-[padding] duration-[var(--dur)] ease-brand">
          {/* The mark is dark artwork, so over the film it sits on a paper
              plate — faded in behind it, so nothing moves. */}
          <span className="relative inline-flex shrink-0">
            <span
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute inset-y-1 -right-1 -left-3 rounded-full bg-paper transition-opacity duration-[var(--dur)] ease-brand",
                overFilm ? "opacity-100" : "opacity-0",
              )}
            />
            <Logo className="relative" />
          </span>

          <PrimaryNav pathname={pathname} reduced={Boolean(reduced)} />

          {/*
           * No "Plan a trip" button. Planning starts on the destinations
           * page now — the first nav item — so a second button beside it
           * pointing at the same place was the bar asking twice.
           *
           * The menu toggle stops at `xl`, which is exactly where the full
           * navigation appears. Below that the drawer *is* the navigation and
           * the toggle is the only way to reach it; above it, the drawer
           * repeats seven labels already sitting in the middle of the same
           * bar. The account control takes its place at the right edge, and
           * shows at every width — signing in is not a desktop-only thing.
           */}
          <div className="flex shrink-0 items-center gap-2 md:gap-3">
            {/*
             * Hidden below `sm`. On a phone the bar already carries the
             * wordmark, the account control and the menu toggle, and a
             * fourth control squeezes the first three. `MenuDrawer` renders
             * the same switcher under "Show prices in", which is where a
             * phone's secondary controls belong — that row is not optional
             * decoration, it is the only way to reach this feature below
             * `sm`. It renders nothing at all if rates are unavailable.
             */}
            <CurrencySwitcher className="max-sm:hidden" />
            <AccountButton />
            <div className="xl:hidden">
              <StairToggle
                ref={toggleRef}
                open={open}
                onClick={() => setOpen((v) => !v)}
              />
            </div>
          </div>
        </div>
      </motion.header>

      {/*
       * Outside the header, not inside it. The header animates on `y`, and a
       * transformed ancestor becomes the containing block for `position:
       * fixed` descendants — nested, the drawer would be trapped inside the
       * 80px header box instead of spanning the viewport.
       */}
      <MenuDrawer
        open={open}
        onClose={close}
        returnFocusTo={toggleRef}
        contact={contact}
      />
    </>
  );
}

/**
 * The centre navigation.
 *
 * Shown from `xl`, not `lg`. Six labels — one of them "Motorcycle tours" —
 * plus the mark, the trip button and the menu measure about 980px, and the
 * content column at 1024px is 864px wide. It fitted in the old header only
 * because that one floated over the page and was allowed to overrun it.
 * Between `lg` and `xl` the drawer carries the navigation, as it does on
 * mobile.
 *
 * One hairline, moved between items with a shared `layoutId`, is deliberately
 * not six independently fading underlines: a single travelling object reads
 * as the cursor being tracked, where six crossfades read as noise. It rests
 * under the current page and follows the pointer while there is one.
 */
function PrimaryNav({
  pathname,
  reduced,
}: {
  pathname: string;
  reduced: boolean;
}) {
  const [hovered, setHovered] = useState<string | null>(null);

  const current =
    primaryNav.find((link) => pathname.startsWith(link.href))?.href ?? null;
  const marked = hovered ?? current;

  return (
    <nav aria-label="Primary" className="hidden shrink-0 xl:block">
      <ul
        onPointerLeave={() => setHovered(null)}
        className="flex items-center gap-1"
      >
        {primaryNav.map((link) => {
          const active = current === link.href;
          return (
            <li key={link.href} className="relative">
              <Link
                href={link.href}
                aria-current={active ? "page" : undefined}
                onPointerEnter={() => setHovered(link.href)}
                onFocus={() => setHovered(link.href)}
                className={cn(
                  // Tighter between 1280 and 1440: eight labels at 14px a side ran
                  // the account control off the right edge of a 1280 laptop.
                  "group relative inline-flex h-10 items-center overflow-hidden px-2 text-14 whitespace-nowrap min-[90rem]:px-3.5",
                  "transition-colors duration-[var(--dur-micro)] ease-brand",
                  active ? "text-ink" : "text-ink-soft hover:text-ink",
                )}
              >
                <RollingLabel>{link.label}</RollingLabel>
              </Link>

              {marked === link.href ? (
                <motion.span
                  aria-hidden="true"
                  // Only the travelling rule carries the layoutId. Under
                  // reduced motion it still moves — it just arrives instantly,
                  // which is the honest version of the same feedback.
                  layoutId="nav-rule"
                  data-motion="nav-rule"
                  transition={
                    reduced
                      ? { duration: 0 }
                      : { type: "spring", stiffness: 520, damping: 40 }
                  }
                  className={cn(
                    "pointer-events-none absolute inset-x-2 bottom-1 block h-px min-[90rem]:inset-x-3.5",
                    active ? "bg-ink" : "bg-[var(--ink-hairline-strong)]",
                  )}
                />
              ) : null}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/**
 * A label that rolls its own duplicate up from underneath on hover.
 *
 * `motion-safe:` rather than a global transition, because the resting state of
 * the understudy is itself a transform — under reduced motion it has to stay
 * parked below the clip, not be reset to `none` on top of the original.
 */
function RollingLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="relative block overflow-hidden py-0.5">
      <span className="block transition-transform duration-[var(--dur-micro)] ease-brand motion-safe:group-hover:-translate-y-[130%]">
        {children}
      </span>
      <span
        aria-hidden="true"
        className="absolute inset-0 block translate-y-[130%] transition-transform duration-[var(--dur-micro)] ease-brand motion-safe:group-hover:translate-y-0"
      >
        {children}
      </span>
    </span>
  );
}

/**
 * The stair glyph: three right-aligned rules stepping down. On hover they
 * level out to full width, one after another; open, they fold into a cross.
 *
 * The stagger is `transition-delay`, not a keyframe sequence, so the rules
 * unwind in reverse when the pointer leaves rather than snapping back.
 */
/**
 * The account control.
 *
 * Same plate as the menu toggle — identical height, radius, hairline and
 * hover — because they are peers at the right edge and anything else makes
 * one of them look like the primary. The label rolls on hover exactly as the
 * nav labels do.
 *
 * It says what clicking it does for the person looking at it: "Sign in" to
 * somebody who is not, and their own first name, beside their initial, to
 * somebody who is — so being signed in is visible on every page, and the
 * dashboard is one click away. While the session is still being read it
 * shows the neutral "Account", so it never flashes the wrong one.
 *
 * The label drops below `sm`, leaving the glyph alone. At 390px the bar is
 * carrying a mark, this and the menu toggle, and two words of chrome is what
 * pushes the toggle off the edge.
 */
function AccountButton() {
  const user = useSessionUser();
  const signedIn = Boolean(user);
  const label = user ? shortName(user) : user === null ? "Sign in" : "Account";
  return (
    <Link
      href={user === null ? "/sign-in" : "/account"}
      aria-label={user ? `Your account (${label})` : undefined}
      className={cn(
        "group inline-flex h-[var(--plate-h)] shrink-0 items-center gap-2.5 rounded-[var(--radius-control)] px-3.5 text-ink sm:gap-3 sm:px-5",
        "border border-[var(--ink-hairline)] transition-[height,border-color,background-color] duration-[var(--dur-micro)] ease-brand",
        "hover:border-[var(--ink-hairline-strong)] hover:bg-[rgb(46_42_36/0.035)]",
        signedIn && "sm:pl-2.5",
      )}
    >
      {user ? (
        <span
          aria-hidden="true"
          className="grid size-7 shrink-0 place-items-center rounded-full bg-ink text-12 font-medium text-night-text uppercase"
        >
          {label.charAt(0)}
        </span>
      ) : (
        <span
          aria-hidden="true"
          className="grid size-5 shrink-0 place-items-center"
        >
          <svg
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
            strokeLinecap="round"
            className="size-5"
            focusable="false"
          >
            <circle cx="10" cy="6.75" r="3.25" />
            <path d="M3.75 16.5c0-3.2 2.8-5 6.25-5s6.25 1.8 6.25 5" />
          </svg>
        </span>
      )}
      <span className="u-label hidden overflow-hidden sm:block">
        <RollingLabel>{label}</RollingLabel>
      </span>
    </Link>
  );
}

function StairToggle({
  open,
  onClick,
  ref,
}: {
  open: boolean;
  onClick: () => void;
  ref: React.Ref<HTMLButtonElement>;
}) {
  return (
    <div>
      <button
        ref={ref}
        type="button"
        onClick={onClick}
        aria-expanded={open}
        aria-controls="site-menu"
        aria-label={open ? "Close menu" : "Open menu"}
        className={cn(
          "group inline-flex h-[var(--plate-h)] shrink-0 items-center gap-3 rounded-[var(--radius-control)] px-4 text-ink md:px-5",
          "border border-[var(--ink-hairline)] transition-[height,border-color,background-color] duration-[var(--dur-micro)] ease-brand",
          "hover:border-[var(--ink-hairline-strong)] hover:bg-[rgb(46_42_36/0.035)]",
        )}
      >
        <span className="u-label hidden overflow-hidden sm:block">
          <RollingLabel>{open ? "Close" : "Menu"}</RollingLabel>
        </span>

        <span
          aria-hidden="true"
          className="relative flex h-3 w-5 flex-col items-end justify-between"
        >
          <span
            className={cn(
              "h-px bg-current transition-all duration-[var(--dur-micro)] ease-brand",
              open
                ? "absolute top-1/2 w-full translate-y-[-0.5px] rotate-45"
                : "w-full",
            )}
          />
          <span
            className={cn(
              "h-px bg-current transition-all delay-[40ms] duration-[var(--dur-micro)] ease-brand",
              open
                ? "w-full scale-x-0 opacity-0"
                : "w-[65%] group-hover:w-full",
            )}
          />
          <span
            className={cn(
              "h-px bg-current transition-all delay-[80ms] duration-[var(--dur-micro)] ease-brand",
              open
                ? "absolute top-1/2 w-full translate-y-[-0.5px] -rotate-45"
                : "w-[35%] group-hover:w-full",
            )}
          />
        </span>
      </button>
    </div>
  );
}
