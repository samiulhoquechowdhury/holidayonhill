import type { Metadata, Viewport } from "next";
import { fontVariables } from "./fonts";
import { site } from "@/config/site";
import { JsonLd, organisationSchema } from "@/components/seo/JsonLd";
import { SmoothScroll } from "@/components/layout/SmoothScroll";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ChromeGate } from "@/components/layout/ChromeGate";
import { CurrencyProvider } from "@/components/currency/CurrencyProvider";
import { getRates } from "@/lib/fx";
import { getSiteCopy } from "@/lib/content-db";
import "./globals.css";

/**
 * Generated rather than static, because the tagline and the description are
 * editable copy now.
 *
 * `metadataBase`, `siteName` and the title template still come from the
 * config: a canonical URL is a build fact, and the template is a layout
 * decision. Only the two strings a reader actually reads come from the row.
 */
export async function generateMetadata(): Promise<Metadata> {
  const copy = await getSiteCopy();
  return {
    metadataBase: new URL(site.url),
    title: {
      default: `${site.name} — ${copy.tagline}`,
      template: `%s — ${site.name}`,
    },
    description: copy.description,
    openGraph: {
      type: "website",
      siteName: site.name,
      locale: "en_IN",
      title: site.name,
      description: copy.description,
    },
    // `summary_large_image` makes the 1200x630 card render full-width rather
    // than as a thumbnail. Inherited by every page; the canonical URL is
    // deliberately NOT set here, because a root-level canonical would cascade
    // "/" onto any page that forgot to override it.
    twitter: { card: "summary_large_image" },
    robots: { index: true, follow: true },
  };
}

export const viewport: Viewport = {
  themeColor: "#FAF7F2",
  width: "device-width",
  initialScale: 1,
  // Never block zoom — pinch-zoom is an accessibility requirement.
  maximumScale: 5,
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  /* Contact details for the menu drawer, which is three client components down. */
  const copy = await getSiteCopy();

  /*
   * Exchange rates, fetched once and handed to the whole tree.
   *
   * On the server, and cached for six hours, so switching currency costs no
   * request at all — the rates are already in the page. `getRates` returns
   * null on any failure and every consumer treats null as "rupees only", so
   * this cannot break a page or a build: it has a six-second timeout for the
   * same reason the weather call does.
   */
  const rates = await getRates();
  return (
    <html lang="en" className={fontVariables}>
      <head>
        {/*
         * Open the connection to the image host before anything asks for an
         * image.
         *
         * Every photograph on the site is served from this origin, and the
         * one above the fold is the LCP element on most routes. Without a
         * hint the browser only starts DNS, TCP and TLS when it parses that
         * `<img>`, which on a throttled connection is three round trips of
         * nothing happening — `/tours/[slug]` was painting its first content
         * in 0.4s and its largest in 3.1s, with no main-thread work in
         * between to explain the gap.
         *
         * `crossOrigin` is required: images are fetched anonymously, and a
         * preconnect without it opens a *different* connection from the one
         * the fetch then uses, so the warm socket goes unused.
         *
         * This goes when the photography moves to `public/media/` and the
         * origin becomes our own — see MEDIA.md.
         */}
        <link
          rel="preconnect"
          href="https://images.unsplash.com"
          crossOrigin=""
        />
        <link rel="dns-prefetch" href="https://images.unsplash.com" />
        {/* The business entity, site-wide. Every other schema on the site
            references it by @id rather than repeating it. */}
        <JsonLd data={organisationSchema()} />
      </head>
      <body>
        <CurrencyProvider rates={rates}>
          <SmoothScroll />
          <a className="u-skip-link" href="#main">
            Skip to content
          </a>
          {/* Both gated: `/admin` is an internal tool and gets none of the
            public site's furniture. See `ChromeGate`. */}
          <ChromeGate>
            <Header contact={copy.contact} />
          </ChromeGate>
          <main id="main">{children}</main>
          {/* Off while the planner is mid-flow — see `.u-flow-hide`. */}
          <ChromeGate>
            <div className="u-flow-hide">
              <Footer />
            </div>
          </ChromeGate>
        </CurrencyProvider>
      </body>
    </html>
  );
}
