import { ImageResponse } from "next/og";
import { OgFrame, ogSize } from "@/lib/og";
import { site } from "@/lib/site";

export const alt = `${site.name} — ${site.tagline}`;
export const size = ogSize;
export const contentType = "image/png";

const sample = String.raw`\int_0^\infty e^{-x^2}\,dx = \frac{\sqrt{\pi}}{2}`;

export default function OpengraphImage() {
  return new ImageResponse(
    <OgFrame footer="LaTeX editor · live preview · PNG / SVG / MathML export">
      <div style={{ fontSize: 84, fontWeight: 800, lineHeight: 1.05, letterSpacing: -2 }}>
        {site.tagline}
      </div>
      <div style={{ fontSize: 40, color: "#c4b5fd" }}>{sample}</div>
    </OgFrame>,
    size,
  );
}
