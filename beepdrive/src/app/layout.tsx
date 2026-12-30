import type { Metadata, Viewport } from "next";
import { Inter, Inter_Tight, Instrument_Serif } from "next/font/google";
import "./globals.css";
import { SmoothScroll } from "@/components/motion/SmoothScroll";
import { site } from "@/config/site";

/*
 * Self-hosted at build time. `swap` so text paints in the fallback at once
 * rather than staying invisible while the face loads — on a slow connection
 * the difference is a page you can read versus a page of gaps.
 */
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});
const interTight = Inter_Tight({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-inter-tight",
  display: "swap",
});
const instrument = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: "italic",
  variable: "--font-instrument",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#ffffff",
  colorScheme: "dark",
  /* So the booking dock can sit above an iPhone's home bar, not under it. */
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} — ${site.tagline}`,
    template: `%s · ${site.name}`,
  },
  description: site.description,
  openGraph: {
    type: "website",
    siteName: site.name,
    locale: "en_IN",
    url: site.url,
    title: `${site.name} — ${site.tagline}`,
    description: site.description,
  },
  twitter: { card: "summary_large_image" },
  /*
   * No canonical here on purpose. A canonical on the root layout cascades to
   * every page that does not override it, so one page missing its own would
   * quietly tell Google it is the homepage. Each page sets its own.
   */
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en-IN"
      className={`${inter.variable} ${interTight.variable} ${instrument.variable}`}
    >
      <body>
        <a
          href="#main"
          className="sr-only text-14 focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-[var(--radius-input)] focus:bg-[var(--color-beep)] focus:px-4 focus:py-2 focus:text-night"
        >
          Skip to content
        </a>
        <SmoothScroll />
        {/* Nav and footer belong to the route groups: the site has both,
            the booking flow has neither. */}
        {children}
        <div aria-hidden="true" className="grain" />
      </body>
    </html>
  );
}
