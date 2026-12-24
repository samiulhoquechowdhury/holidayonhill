import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /**
   * Where the build output goes.
   *
   * `next dev` and `next build` both write to `.next` by default, so running a
   * build while a dev server is up moves the dev server's own manifests and
   * chunks out from under it. The dev server does not notice: it keeps serving,
   * and every request returns a 500 with nothing in the browser to say why.
   *
   * Point a verification build somewhere else and the two never collide:
   *
   *     NEXT_DIST_DIR=.next-verify pnpm build
   *     NEXT_DIST_DIR=.next-verify pnpm start -p 3270
   *
   * `next start` reads this config too, so the variable has to be set for both
   * commands or start will look in the wrong place.
   */
  distDir: process.env.NEXT_DIST_DIR ?? ".next",

  /**
   * `/tours` was the trip planner and is now the destinations page — one tab
   * asking one question instead of two asking the same one. The redirect
   * keeps every bookmark, every share and anything the crawler has already
   * seen pointing somewhere real, and Next carries the query string across,
   * so `/tours?state=sikkim` still opens the planner on Sikkim.
   *
   * Temporary rather than permanent: a 308 is cached by the browser
   * indefinitely and this structure is a week old. Make it permanent once it
   * has settled.
   *
   * Only the index moves. The forty-seven trips at `/tours/[slug]` stay where
   * they are, and this rule does not touch them.
   */
  /**
   * Uploaded photographs.
   *
   * They live on a Railway volume attached to the API, not in this build:
   * the two services have separate, ephemeral filesystems, so anything the
   * API writes is invisible here and anything written here is lost on the
   * next deploy. The rewrite lets the stored paths stay origin-relative
   * (`/media/x.webp`), which is what `src/lib/image-loader.ts` and every
   * `image` column already assume — no absolute URLs in the database, and
   * swapping the API host is a variable change rather than a migration.
   *
   * `afterFiles` is the important part: anything genuinely present in
   * `public/media/` still wins, so local development keeps working against
   * files on disk and only falls through to the API for what is not there.
   */
  async rewrites() {
    const api = process.env.NEXT_PUBLIC_API_URL;
    if (!api) return [];
    const origin = api.replace(/\/api\/v1\/?$/, "");
    return {
      beforeFiles: [],
      afterFiles: [
        { source: "/media/:path*", destination: `${origin}/media/:path*` },
      ],
      fallback: [],
    };
  },

  async redirects() {
    return [
      { source: "/tours", destination: "/destinations", permanent: false },
      /* Bike and scooter hire is BeepDrive's, on its own site. */
      {
        source: "/rentals/:path*",
        destination: "https://beepdrive.in",
        permanent: false,
      },
      /**
       * `www` is a second certificate on the same Railway service, not a
       * separate deployment, so without this both hostnames would serve the
       * site and split its search ranking. The apex is canonical — see
       * `site.url`. Permanent is correct here: this will not change again.
       */
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.holidayonhill.com" }],
        destination: "https://holidayonhill.com/:path*",
        permanent: true,
      },
    ];
  },

  images: {
    /**
     * Mock photography only. Every remote host listed here is a placeholder
     * source used while the client's own shoot is outstanding — see
     * `src/config/showcase.ts` and MEDIA.md. When the real assets land under
     * `public/media/`, this whole block goes away with them.
     */
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "plus.unsplash.com" },
    ],
    /**
     * Resizing is delegated to the image host rather than done here. The
     * reasoning, and the conditions for reverting it, are in
     * src/lib/image-loader.ts — read that before changing this.
     */
    loader: "custom",
    loaderFile: "./src/lib/image-loader.ts",
  },
};

export default nextConfig;
