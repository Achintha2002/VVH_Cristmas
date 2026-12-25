import { ImageResponse } from "next/og";

export const alt = "VVH Solutions — Merry Christmas & Happy New Year 2027";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#08090C",
          backgroundImage:
            "radial-gradient(circle at 50% 25%, rgba(212, 175, 55, 0.18), transparent 60%)",
          border: "2px solid rgba(212, 175, 55, 0.35)",
          color: "#FFFFFF",
          padding: "60px",
          textAlign: "center",
        }}
      >
        <div
          style={{
            fontSize: 18,
            letterSpacing: "0.3em",
            textTransform: "uppercase",
            color: "#D4AF37",
            marginBottom: 24,
          }}
        >
          VVH SOLUTIONS • TEAM EDITION
        </div>
        <div
          style={{
            fontSize: 64,
            fontWeight: 700,
            lineHeight: 1.15,
            color: "#F3E5AB",
          }}
        >
          Merry Christmas &amp; Happy New Year 2027
        </div>
        <div
          style={{
            fontSize: 24,
            color: "#A1A1AA",
            marginTop: 24,
            letterSpacing: "0.14em",
          }}
        >
          INNOVATE. DESIGN. INSPIRE.
        </div>
      </div>
    ),
    { ...size }
  );
}
