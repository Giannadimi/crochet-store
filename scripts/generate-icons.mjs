// Phones and browsers need app icons at fixed pixel sizes (192, 512, 180), so this
// resizes YOUR flower logo (public/brand/flower-on-lavender.png) into public/icons/.
// Nothing new is drawn. Run after changing the logo:  npm run icons
import sharp from "sharp";
import { mkdir } from "node:fs/promises";

const BRAND = "public/brand";
const ICON_SOURCE = `${BRAND}/flower-on-lavender.png`; // full-bleed square: ideal for app icons

await mkdir("public/icons", { recursive: true });

/** Rounded-corner mask for the "any" purpose icons (Android/desktop masks maskable ones itself). */
const rounded = (size) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${Math.round(size * 0.22)}"/></svg>`);

async function icon(file, size, { round = false } = {}) {
  let img = sharp(ICON_SOURCE).resize(size, size);
  if (round) img = sharp(await img.png().toBuffer()).composite([{ input: rounded(size), blend: "dest-in" }]);
  await img.png({ compressionLevel: 9 }).toFile(file);
  console.log("wrote", file);
}

// The flower sits well inside the 80% maskable safe zone, so the art works full-bleed.
await icon("public/icons/icon-192.png", 192, { round: true });
await icon("public/icons/icon-512.png", 512, { round: true });
await icon("public/icons/maskable-512.png", 512);
await icon("public/icons/apple-touch-icon.png", 180); // iOS applies its own corner mask
