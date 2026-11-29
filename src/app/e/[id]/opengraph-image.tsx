import { ImageResponse } from "next/og";
import { OgFrame, ogSize } from "@/lib/og";
import { site } from "@/lib/site";
import { equationId } from "@/lib/validation";
import { equationsRepo } from "@/server/repositories";

export const alt = "Equation preview";
export const size = ogSize;
export const contentType = "image/png";

/** Social preview card for public equations (title + LaTeX source). */
export default async function OpengraphImage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const parsed = equationId.safeParse(id);
  const eq = parsed.success ? await equationsRepo().getPublic(parsed.data) : null;

  const title = eq?.title ?? site.name;
  const source = eq ? (eq.latex.length > 220 ? `${eq.latex.slice(0, 220)}…` : eq.latex) : "";

  return new ImageResponse(
    <OgFrame footer={eq ? `Shared by ${eq.author.name}` : site.tagline}>
      <div style={{ fontSize: 64, fontWeight: 700, lineHeight: 1.1 }}>{title}</div>
      {source && (
        <div
          style={{
            fontSize: 30,
            fontFamily: "monospace",
            color: "#c4b5fd",
            lineHeight: 1.4,
            wordBreak: "break-all",
          }}
        >
          {source}
        </div>
      )}
    </OgFrame>,
    size,
  );
}
