// Generates PWA icons from an inline SVG. Run: npm run icons
// Replace LOGO with your own artwork (keep the 512×512 viewBox).
import sharp from "sharp";
import { mkdir } from "node:fs/promises";

const BG = "#B8613D";
const FG = "#F7F1E6";

// A yarn ball. `scale` shrinks it for the maskable safe zone (inner 80%).
const logo = (scale, rounded) => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="${rounded ? 112 : 0}" fill="${BG}"/>
  <g transform="translate(256 256) scale(${scale}) translate(-256 -256)">
    <circle cx="256" cy="256" r="150" fill="none" stroke="${FG}" stroke-width="22"/>
    <g fill="none" stroke="${FG}" stroke-width="16" stroke-linecap="round">
      <path d="M118 210q138 70 270-30"/>
      <path d="M112 290q150 70 286-40"/>
      <path d="M168 376q110-20 170-232"/>
      <path d="M352 380q40 30 70 10"/>
    </g>
  </g>
</svg>`;

await mkdir("public/icons", { recursive: true });

const jobs = [
  ["public/icons/icon-192.png", 192, logo(1, true)],
  ["public/icons/icon-512.png", 512, logo(1, true)],
  ["public/icons/maskable-512.png", 512, logo(0.72, false)],
  ["public/icons/apple-touch-icon.png", 180, logo(0.85, false)], // iOS applies its own mask
];

for (const [file, size, svg] of jobs) {
  await sharp(Buffer.from(svg)).resize(size, size).png().toFile(file);
  console.log("wrote", file);
}
