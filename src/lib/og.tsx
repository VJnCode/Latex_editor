import type { ReactNode } from "react";
import { site } from "@/lib/site";

export const ogSize = { width: 1200, height: 630 };

const markSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse"><stop stop-color="${site.colors.from}"/><stop offset="1" stop-color="${site.colors.to}"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="url(#g)"/><path d="M35 14.5c-1.5-1-3.2-1.3-4.8-.8-2.8.8-4.2 3.4-4.4 7.2l-1.1 22.2c-.2 3.8-1.7 6.4-4.5 7.2-1.6.5-3.3.2-4.8-.8" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M37 29h11M37 37.5h11" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="4.5" stroke-linecap="round"/></svg>`;

export const markDataUri = `data:image/svg+xml;base64,${Buffer.from(markSvg).toString("base64")}`;

/** Shared frame for social preview cards (rendered by `next/og`). */
export function OgFrame({ children, footer }: { children: ReactNode; footer: ReactNode }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 72,
        background: `radial-gradient(circle at 85% 0%, ${site.colors.from}55 0%, transparent 45%), radial-gradient(circle at 0% 100%, ${site.colors.to}44 0%, transparent 50%), ${site.colors.ink}`,
        color: "#fafafa",
        fontFamily: "sans-serif",
      }}
    >
      <div
        style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 36, fontWeight: 700 }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- rendered by Satori, not the browser */}
        <img src={markDataUri} width={56} height={56} alt="" />
        {site.name}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>{children}</div>
      <div style={{ display: "flex", fontSize: 24, color: "#a1a1aa" }}>{footer}</div>
    </div>
  );
}
