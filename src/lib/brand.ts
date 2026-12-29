/**
 * Jasmine Crochet logos: the original files in public/brand/, used as-is.
 * next/image serves resized copies automatically, so there are no hand-made derivatives.
 * The stamps and wordmarks have transparent space around the artwork; components crop with CSS.
 */
export const LOGOS = {
  wordmarkPinkButter: { src: "/brand/wordmark-pink-butter.png", width: 1600, height: 1600 },
  wordmarkButterLavender: { src: "/brand/wordmark-butter-lavender.png", width: 1600, height: 1600 },
  wordmarkPinkGreen: { src: "/brand/wordmark-pink-green.png", width: 1600, height: 1600 },
  flowerOnPink: { src: "/brand/flower-on-pink.png", width: 4800, height: 4800 },
  flowerOnLavender: { src: "/brand/flower-on-lavender.png", width: 4800, height: 4800 },
  flowerOnCream: { src: "/brand/flower-on-cream.png", width: 4800, height: 4800 },
  stampGreen: { src: "/brand/stamp-green.png", width: 4800, height: 4800 },
  stampLavender: { src: "/brand/stamp-lavender.png", width: 4800, height: 4800 },
  stampWhite: { src: "/brand/stamp-white.png", width: 4800, height: 4800 },
} as const;

/** Shown when someone shares a link to the shop. Products with photos use their own photo. */
export const SHARE_IMAGE = { url: "/brand/share.jpg", width: 1200, height: 630, alt: "Jasmine Crochet" };

export const INSTAGRAM_URL = "https://www.instagram.com/jasmine.crochet.gr/";

/** "Follow us" in the footer. Paste the address of a profile to show it; empty ones stay hidden. */
export const SOCIALS = [
  { id: "instagram", label: "Instagram", url: INSTAGRAM_URL },
  { id: "tiktok", label: "TikTok", url: "" },
  { id: "facebook", label: "Facebook", url: "" },
] as const;
