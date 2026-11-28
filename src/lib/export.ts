"use client";

import { toBlob, toPng, toSvg } from "html-to-image";

export type ImageFormat = "png" | "svg";

export interface ExportOptions {
  /** CSS color, or `null` for a transparent background. */
  background: string | null;
  /** Device pixel ratio for raster output. */
  scale?: number;
}

const baseOptions = (opts: ExportOptions) => ({
  pixelRatio: opts.scale ?? 3,
  backgroundColor: opts.background ?? undefined,
  // Exports are always dark ink so they read on white documents, regardless of UI theme.
  style: { color: "#0a0a0a", margin: "0" },
  cacheBust: true,
});

export function slugify(title: string) {
  return (
    title
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^\w\s-]/g, "")
      .trim()
      .replace(/[\s_-]+/g, "-")
      .slice(0, 60) || "equation"
  );
}

function download(href: string, filename: string) {
  const a = document.createElement("a");
  a.href = href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export async function exportImage(
  node: HTMLElement,
  format: ImageFormat,
  filename: string,
  opts: ExportOptions,
) {
  const dataUrl =
    format === "png" ? await toPng(node, baseOptions(opts)) : await toSvg(node, baseOptions(opts));
  download(dataUrl, `${slugify(filename)}.${format}`);
}

export async function copyImageToClipboard(node: HTMLElement, opts: ExportOptions) {
  if (typeof ClipboardItem === "undefined")
    throw new Error("Image copy is not supported in this browser");
  // Pass the promise directly so Safari keeps the user-gesture context.
  const blob = toBlob(node, baseOptions(opts)).then((b) => {
    if (!b) throw new Error("Could not render image");
    return b;
  });
  await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
}

export async function copyText(text: string) {
  await navigator.clipboard.writeText(text);
}
