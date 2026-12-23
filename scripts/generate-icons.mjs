// Phones and browsers need app icons at fixed pixel sizes (192, 512, 180), so this
// places YOUR round stamp logo (public/brand/stamp-green.png) on the site's off-white
// background and resizes it into public/icons/. Nothing new is drawn.
// Run after changing the logo:  npm run icons
import sharp from "sharp";
import { mkdir } from "node:fs/promises";

const ICON_SOURCE = "public/brand/stamp-green.png"; // transparent PNG, the circle fills ~48% of it
const BACKGROUND = "#fffbf5"; // same as the site / manifest background

await mkdir("public/icons", { recursive: true });

// Crop the transparent padding once so "fill" below refers to the stamp itself.
const stamp = await sharp(ICON_SOURCE).trim().toBuffer();

/** Rounded-corner mask for the "any" purpose icons (Android/desktop mask the maskable one themselves). */
const rounded = (size) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${Math.round(size * 0.22)}"/></svg>`);

/** fill = stamp diameter as a share of the icon. */
async function icon(file, size, fill, { round = false } = {}) {
  const d = Math.round(size * fill);
  const art = await sharp(stamp).resize(d, d, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).toBuffer();
  const layers = [{ input: art, gravity: "center" }];
  if (round) layers.push({ input: rounded(size), blend: "dest-in" });
  await sharp({ create: { width: size, height: size, channels: 4, background: BACKGROUND } })
    .composite(layers)
    .png({ compressionLevel: 9 })
    .toFile(file);
  console.log("wrote", file);
}

await icon("public/icons/icon-192.png", 192, 0.86, { round: true });
await icon("public/icons/icon-512.png", 512, 0.86, { round: true });
// Maskable: Android may crop to a circle of 80% diameter, so the stamp stays inside it.
await icon("public/icons/maskable-512.png", 512, 0.76);
await icon("public/icons/apple-touch-icon.png", 180, 0.84); // iOS applies its own corner mask
