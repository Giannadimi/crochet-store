import type en from "@/messages/en.json";
import { formatPrice } from "@/lib/format";
import type { Availability } from "@/lib/products";

/**
 * Languages of the shop. English lives at "/", Greek at "/el". The texts are in
 * src/messages/en.json and el.json; both must have the same keys (checked by TypeScript).
 */
export const LANGS = ["en", "el"] as const;
export type Lang = (typeof LANGS)[number];
export const DEFAULT_LANG: Lang = "en";
/** The EN / ΕΛ switcher is hidden for now. Set to true to show it again. */
export const SHOW_LANGUAGE_SWITCHER: boolean = false;
/** Remembers the language someone picked with the switcher. Read in src/proxy.ts. */
export const LANG_COOKIE = "lang";
export const LANG_NAMES: Record<Lang, { short: string; full: string }> = {
  en: { short: "EN", full: "English" },
  el: { short: "ΕΛ", full: "Ελληνικά" },
};

export const hasLang = (value: unknown): value is Lang => (LANGS as readonly unknown[]).includes(value);

export type Messages = typeof en;
/** Texts sent to the browser: everything except what only the server uses. */
export type ShopMessages = Omit<Messages, "meta" | "products" | "colors" | "sizes" | "help" | "success" | "order" | "stages" | "checkout" | "email">;

/** Fill in {placeholders}. */
export const fmt = (text: string, vars: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in vars ? String(vars[key]) : whole));

/** The address of a page in a language: ("el", "/help#care") → "/el/help#care". */
export function localPath(lang: Lang, path: string): string {
  if (lang === DEFAULT_LANG) return path;
  return `/${lang}${/^\/(?=[?#]|$)/.test(path) ? path.slice(1) : path}`;
}

/** The address without its language: "/el/help" → "/help". */
export const stripLang = (pathname: string) => pathname.replace(/^\/(?:en|el)(?=\/|$)/, "") || "/";

/** Texts plus the helpers that depend on the language. */
export function makeI18n<M extends Pick<Messages, "hours" | "product">>(lang: Lang, m: M) {
  const hours = (h: number) => {
    if (h < 1) return m.hours.under;
    if (h === 1) return m.hours.one;
    return fmt(m.hours.many, { n: h.toLocaleString(lang === "el" ? "el-GR" : "en-IE", { maximumFractionDigits: 1 }) });
  };
  return {
    lang,
    m,
    href: (path: string) => localPath(lang, path),
    price: (cents: number) => formatPrice(cents, lang),
    /** "about 9 hours" */
    hours,
    /** "About 9 hours" */
    hoursStart: (h: number) => hours(h).replace(/^./, (c) => c.toUpperCase()),
    availability: (a: Availability) =>
      a.type === "ready-to-ship" ? m.product.readyToShip : fmt(m.product.madeToOrderDays, { min: a.minDays, max: a.maxDays }),
  };
}
