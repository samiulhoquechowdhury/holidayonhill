import { ImageResponse } from "next/og";
import { site } from "@/config/site";

export const alt = `${site.name} — ${site.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/**
 * The card that appears when the site is shared.
 *
 * Drawn rather than photographed, and with no webfont fetched: `ImageResponse`
 * runs on every request for the image, and a font download inside it is a
 * network call that can fail and leave the card blank. The system stack at
 * this size is indistinguishable in a 1200×630 thumbnail.
 */
export default function Image() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: "#17191c",
        padding: "72px 80px",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <div
          style={{
            width: 18,
            height: 18,
            borderRadius: 999,
            background: "#b9fe07",
            display: "flex",
          }}
        />
        <div
          style={{
            fontSize: 30,
            color: "#ffffff",
            letterSpacing: "0.22em",
            textTransform: "uppercase",
            display: "flex",
          }}
        >
          {site.name}
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column" }}>
        <div
          style={{
            fontSize: 82,
            color: "#ffffff",
            lineHeight: 1.05,
            letterSpacing: "-0.03em",
            display: "flex",
          }}
        >
          Hire a bike.
        </div>
        <div
          style={{
            fontSize: 82,
            color: "#b9fe07",
            lineHeight: 1.05,
            letterSpacing: "-0.03em",
            display: "flex",
          }}
        >
          Keep your own plans.
        </div>
      </div>

      <div
        style={{
          fontSize: 30,
          color: "rgba(255,255,255,0.65)",
          display: "flex",
        }}
      >
        Self-drive scooters and motorcycles · {site.city}, {site.state}
      </div>
    </div>,
    size,
  );
}
