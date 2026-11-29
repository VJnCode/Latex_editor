/**
 * Rasterises src/app/icon.svg into the PNG/ICO assets browsers and app stores expect.
 * Run after changing the logo:  node scripts/generate-icons.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const rounded = readFileSync("src/app/icon.svg", "utf8");
// Full-bleed variant: iOS and Android launchers apply their own corner mask.
const square = rounded.replace('rx="16"', 'rx="0"');

async function render(page, size, { svg = rounded, padding = 0, background } = {}) {
  const inner = size - padding * 2;
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(
    `<html><body style="margin:0;background:${background ?? "transparent"};display:grid;place-items:center;width:${size}px;height:${size}px">` +
      svg.replace("<svg ", `<svg width="${inner}" height="${inner}" `) +
      "</body></html>",
  );
  return page.screenshot({ omitBackground: !background, type: "png" });
}

/** ICO container holding PNG images (supported by every modern browser). */
function ico(images) {
  const header = Buffer.alloc(6 + 16 * images.length);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach(({ size, data }, i) => {
    const e = 6 + i * 16;
    header.writeUInt8(size >= 256 ? 0 : size, e);
    header.writeUInt8(size >= 256 ? 0 : size, e + 1);
    header.writeUInt16LE(1, e + 4);
    header.writeUInt16LE(32, e + 6);
    header.writeUInt32LE(data.length, e + 8);
    header.writeUInt32LE(offset, e + 12);
    offset += data.length;
  });
  return Buffer.concat([header, ...images.map((i) => i.data)]);
}

const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });

const sizes = [16, 32, 48];
const icoImages = [];
for (const size of sizes) icoImages.push({ size, data: await render(page, size) });
writeFileSync("src/app/favicon.ico", ico(icoImages));

writeFileSync("src/app/apple-icon.png", await render(page, 180, { svg: square }));
writeFileSync("public/icon-192.png", await render(page, 192));
writeFileSync("public/icon-512.png", await render(page, 512));
// The glyph already sits inside the maskable safe zone (central 80% circle).
writeFileSync("public/icon-maskable-512.png", await render(page, 512, { svg: square }));

await browser.close();
console.log("icons written");
