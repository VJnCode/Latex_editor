import { ImageResponse } from "next/og";
import { equationId } from "@/lib/validation";
import { equationsRepo } from "@/server/repositories";

export const alt = "Equation preview";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Social preview card for public equations (title + LaTeX source). */
export default async function OpengraphImage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const parsed = equationId.safeParse(id);
  const eq = parsed.success ? await equationsRepo().getPublic(parsed.data) : null;

  const title = eq?.title ?? "Equation Editor";
  const source = eq ? (eq.latex.length > 220 ? `${eq.latex.slice(0, 220)}…` : eq.latex) : "";

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 72,
        background: "linear-gradient(135deg, #0a0a0a 0%, #1f1f2e 100%)",
        color: "#fafafa",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 28, opacity: 0.8 }}>
        <div
          style={{
            display: "flex",
            width: 48,
            height: 48,
            borderRadius: 10,
            background: "#fafafa",
            color: "#0a0a0a",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 32,
          }}
        >
          ∑
        </div>
        Equation Editor
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
        <div style={{ fontSize: 64, fontWeight: 700, lineHeight: 1.1 }}>{title}</div>
        {source && (
          <div
            style={{
              fontSize: 30,
              fontFamily: "monospace",
              color: "#a1a1aa",
              lineHeight: 1.4,
              wordBreak: "break-all",
            }}
          >
            {source}
          </div>
        )}
      </div>
      <div style={{ fontSize: 24, color: "#a1a1aa" }}>
        {eq ? `Shared by ${eq.author.name}` : "Write, preview and export LaTeX"}
      </div>
    </div>,
    size,
  );
}
