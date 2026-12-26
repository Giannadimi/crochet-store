import type { Lang } from "@/lib/i18n";

const LOCALES: Record<Lang, string> = { en: "en-IE", el: "el-GR" };
const euros = (lang: Lang, decimals: number) =>
  new Intl.NumberFormat(LOCALES[lang], { style: "currency", currency: "EUR", minimumFractionDigits: decimals });
const full = { en: euros("en", 2), el: euros("el", 2) };
const short = { en: euros("en", 0), el: euros("el", 0) };

/** "€92.00" in English, "92,00 €" in Greek. */
export function formatPrice(cents: number, lang: Lang = "en"): string {
  return full[lang].format(cents / 100);
}

/** Without ".00" when it's a whole number of euros: "€60". */
export function formatWholePrice(cents: number, lang: Lang): string {
  return (cents % 100 ? full : short)[lang].format(cents / 100);
}

export const SITE_ICONS = {
  icon: [
    { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
  ],
  apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
};

export function siteUrl(fallbackOrigin?: string): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "");
  return configured || fallbackOrigin || "http://localhost:3000";
}
