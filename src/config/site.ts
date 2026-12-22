/**
 * Brand and site-wide constants.
 *
 * The wordmark renders from `logo.src` when that file exists and falls back to
 * type set in the display face otherwise — see components/layout/Logo.tsx.
 * Drop the supplied logo at public/brand/logo.svg to switch it on.
 */

export const site = {
  name: "Holiday on Hill",
  /** Short form for tight spaces (mobile header, footer meta). */
  shortName: "HOH",
  tagline: "The eight states of Northeast India, properly travelled.",
  description:
    "Guided tours, motorcycle expeditions, homestays and events across Assam, Meghalaya, Arunachal Pradesh, Nagaland, Manipur, Mizoram, Tripura and Sikkim — with Inner Line Permits handled for you.",
  /** The registered production domain. `www` redirects here (see middleware.ts). */
  url: "https://holidayonhill.com",
  locale: "en-IN",
  currency: "INR",
  logo: {
    /**
     * Set `false` to fall back to the typographic wordmark — the header keeps
     * working either way, so no broken image can ever ship.
     */
    enabled: true,
    /**
     * Derived from the supplied `public/HOH Logo.png`: outer white flood-
     * filled to transparent from the corners (so the white icons *inside* the
     * letterforms survive), trimmed of its padding, and resized to 240px tall.
     * The source file is kept for re-export, as is the full-size PNG at
     * `public/brand/logo.png` — regenerate this WebP from that, never from
     * this file.
     *
     * **WebP at 320px, not the 621px PNG.** The mark renders 28-32px tall in
     * the header of every route, and the PNG was 92KB of which Lighthouse
     * called 90KB waste on every page of the site. This is 12KB and still
     * nearly twice the pixels a 2x display asks for. It cannot be resized at
     * request time: the custom loader in `lib/image-loader.ts` passes local
     * files through untouched, which is why `Logo.tsx` declares
     * `unoptimized` — so the file in `public/` has to be the right size
     * already.
     *
     *     magick public/brand/logo.png -resize 320x -strip \
     *       -define webp:method=6 -quality 90 public/brand/logo.webp
     *
     * The artwork reads "Holiday on Hill — Northeast India" and agrees with
     * `site.name`. It was the name that was wrong, not the logo: the domain
     * holidayonhill.com settled it, and the site was renamed to match on
     * 2026-12-17.
     */
    src: "/brand/logo.webp",
    width: 320,
    height: 124,
    alt: "Holiday on Hill",
  },
  contact: {
    email: "holidayonhillguwahati@gmail.com",
    phone: "+91 92824 48756",
    /*
     * Shared with BeepDrive: one WhatsApp line answers both businesses.
     * Digits only with the country code, the form wa.me wants.
     */
    whatsapp: "919282448756",
    address: "Guwahati, Assam, India",
  },
  social: [
    { label: "Instagram", href: "https://instagram.com" },
    { label: "YouTube", href: "https://youtube.com" },
    { label: "Facebook", href: "https://facebook.com" },
  ],
} as const;

export type Site = typeof site;

/** A wa.me link from the digits-only number. */
export function whatsappHref(digits: string): string {
  return `https://wa.me/${digits.replace(/\D/g, "")}`;
}
