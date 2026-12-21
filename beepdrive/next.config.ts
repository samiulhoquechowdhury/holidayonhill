import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /**
   * Where Next considers the project to start.
   *
   * This folder has its own lockfile, and so does the repository root one
   * level up. Left to guess, Next picks the root and traces the main site's
   * dependencies into this build's output — and warns about it on every
   * build. Pinning it here keeps the trace to this app.
   */
  outputFileTracingRoot: __dirname,

  /**
   * Where the build output goes.
   *
   * Same escape hatch as the main site, for the same reason: `next dev` and
   * `next build` both write to `.next`, so a verification build run while a
   * dev server is up moves that server's manifests out from under it and
   * every request starts 500ing with nothing in the browser to say why.
   *
   *     NEXT_DIST_DIR=.next-verify pnpm build
   */
  distDir: process.env.NEXT_DIST_DIR ?? ".next",

  /**
   * Photographs of the fleet.
   *
   * They are uploaded through the shared admin and stored on the API's
   * Railway volume, so they are served by the API and not from this build.
   * Rewriting `/media/*` across means a path saved in the database — which is
   * what the admin's image picker writes — resolves on both sites without
   * either of them needing to know the API's hostname in markup.
   *
   * `afterFiles` rather than `beforeFiles`, so anything genuinely in
   * `public/` still wins locally.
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
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.beepdrive.in" }],
        destination: "https://beepdrive.in/:path*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
