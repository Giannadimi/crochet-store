import { Geom, Literata, Outfit, Shrikhand } from "next/font/google";

// Fonts picked to echo the logos: Shrikhand (retro swash script, like the wordmark) for headings,
// Outfit (geometric sans, like the stamp lettering) for everything else. Neither has Greek letters,
// so Greek falls through to the closest match: Literata's heavy italic, and Geom. That only works
// without the automatic Arial/Times fallback, which has Greek letters and would win.
const shrikhand = Shrikhand({ subsets: ["latin"], weight: "400", variable: "--font-shrikhand", display: "swap", adjustFontFallback: false });
const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit", display: "swap", adjustFontFallback: false });
const literata = Literata({ subsets: ["greek"], weight: "900", style: "italic", variable: "--font-literata", display: "swap", preload: false });
const geom = Geom({ subsets: ["greek"], variable: "--font-geom", display: "swap", preload: false });

export const fontVariables = [shrikhand, outfit, literata, geom].map((f) => f.variable).join(" ");
