import type { ColorSwatch, Product } from "@/lib/products";

/** Brand colour blocks. `bg` is the block, `soft` a flower printed on it, `text` readable on top. */
export const TONES = [
  { id: "pink", name: "Pink", bg: "#ffa2dc", soft: "#ffb9e5", text: "#0a3d2c", outline: "#936fff", petals: "#ffdd9f" },
  { id: "lilac", name: "Lilac", bg: "#b9a2ff", soft: "#c9b7ff", text: "#0a3d2c", outline: "#ffdd9f", petals: "#f345ff" },
  { id: "butter", name: "Butter", bg: "#ffdd9f", soft: "#ffe8bd", text: "#0a3d2c", outline: "#006a47", petals: "#ffa2dc" },
  { id: "green", name: "Green", bg: "#006a47", soft: "#0b7a55", text: "#ffffff", outline: "#ffa2dc", petals: "#ffdd9f" },
] as const;

export type Tone = (typeof TONES)[number];
export const toneAt = (index: number): Tone => TONES[Math.max(0, index) % TONES.length];

/** The most colourful yarn, so illustrated products don't all start out beige. */
export function boldestColor(product: Product): ColorSwatch {
  const strength = ({ hex }: ColorSwatch) => {
    const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    return Math.max(...rgb) - Math.min(...rgb);
  };
  return product.colors.reduce((best, c) => (strength(c) > strength(best) ? c : best));
}
