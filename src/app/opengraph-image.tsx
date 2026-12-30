import { ImageResponse } from "next/og";
import { site } from "@/config/site";

/**
 * The default social card, used by every page that does not supply its own.
 *
 * Drawn rather than photographed on purpose: the site's photography is still
 * placeholder stock, and a wrong photograph on a shared link is worse than
 * none. This uses the brand palette and the logo's orange roundel instead, so
 * it is correct now and stays correct when the real shoot lands.
 *
 * No custom font is loaded. Fetching one at build time is a build-breaking
 * dependency on a third party for a decorative asset — the system stack is a
 * fair trade for a card that cannot fail to render.
 */
export const alt = `${site.name} — ${site.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpengraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        backgroundColor: "#faf7f2",
        padding: "72px 80px",
      }}
    >
      {/* The roundel, echoing the logo's O without redrawing its lettering,
            which would be illegible at any size a card is actually seen. */}
      <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
        <div
          style={{
            width: 92,
            height: 92,
            borderRadius: 46,
            backgroundColor: "#f35c08",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: 17,
              backgroundColor: "#faf7f2",
            }}
          />
        </div>
        <div
          style={{
            fontSize: 34,
            color: "#5e5750",
            letterSpacing: 2,
            textTransform: "uppercase",
          }}
        >
          Northeast India
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <div
          style={{
            fontSize: 82,
            lineHeight: 1.05,
            color: "#2e2a24",
            fontWeight: 700,
            letterSpacing: -2,
          }}
        >
          {site.name}
        </div>
        <div
          style={{
            fontSize: 38,
            lineHeight: 1.3,
            color: "#5e5750",
            maxWidth: 900,
          }}
        >
          {site.tagline}
        </div>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderTop: "2px solid rgba(46,42,36,0.12)",
          paddingTop: 28,
        }}
      >
        <div style={{ fontSize: 30, color: "#2e2a24" }}>
          {site.url.replace("https://", "")}
        </div>
        <div style={{ fontSize: 28, color: "#7a5e39" }}>
          Inner Line Permits handled
        </div>
      </div>
    </div>,
    size,
  );
}
