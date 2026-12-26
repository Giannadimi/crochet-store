import "server-only";
import { notFound } from "next/navigation";
import { makeI18n, hasLang, localPath, type Lang, type Messages, type ShopMessages } from "@/lib/i18n";
import type { Product, ProductTexts } from "@/lib/products";
import el from "@/messages/el.json";
import en from "@/messages/en.json";

export const MESSAGES: Record<Lang, Messages> = { en, el };

export const i18nFor = (lang: Lang) => makeI18n(lang, MESSAGES[lang]);

/** For pages: takes the [lang] part of the address and shows "not found" for anything else. */
export async function pageI18n(params: Promise<{ lang: string }>) {
  const { lang } = await params;
  if (!hasLang(lang)) notFound();
  return i18nFor(lang);
}

export function shopMessages(lang: Lang): ShopMessages {
  const { meta, products, colors, sizes, help, success, order, stages, checkout, email, ...shop } = MESSAGES[lang];
  return shop;
}

/** Tells search engines where the same page is in each language. */
export const alternates = (lang: Lang, path: string) => ({
  canonical: localPath(lang, path),
  languages: { en: path, el: localPath("el", path), "x-default": path },
});

interface JsonText {
  name: string;
  tagline: string;
  description: string;
  fiber: string;
  care: string[];
  dimensions?: string;
  fits?: Record<string, string>;
}
const starting = (lang: Lang) => MESSAGES[lang].products as Record<string, JsonText | undefined>;
const lookup = (o: object, key: string) => (o as Record<string, string | undefined>)[key];

/**
 * A product's Greek texts: what was typed in the studio, or else el.json. The file is only used
 * while the English is still the one it translates, so an edited product never shows an old text.
 */
export function greekTexts(p: Product): ProductTexts {
  const own = p.el ?? {};
  const from = starting("en")[p.id];
  const to = starting("el")[p.id];
  const pick = (key: "name" | "tagline" | "description" | "fiber" | "dimensions") =>
    own[key] || (from && to && from[key] === p[key] ? to[key] : undefined);
  const known = (list: "colors" | "sizes", id: string, text: string) =>
    lookup(en[list], id) === text ? lookup(el[list], id) : undefined;
  const filled = (pairs: [string, string | undefined][]) =>
    Object.fromEntries(pairs.filter((x): x is [string, string] => Boolean(x[1])));
  return {
    name: pick("name"),
    tagline: pick("tagline"),
    description: pick("description"),
    fiber: pick("fiber"),
    dimensions: pick("dimensions"),
    care: own.care?.length ? own.care : from && to && from.care.join("\n") === p.care.join("\n") ? to.care : undefined,
    colors: filled(p.colors.map((c) => [c.id, own.colors?.[c.id] || known("colors", c.id, c.name)])),
    sizes: filled(p.sizes.map((s) => [s.id, known("sizes", s.id, s.label)])),
    fits: filled(p.sizes.map((s) => [s.id, own.fits?.[s.id] || (s.fit && from?.fits?.[s.id] === s.fit ? to?.fits?.[s.id] : undefined)])),
  };
}

/** The product with its texts in `lang`. Anything not translated stays in English. */
export function localizeProduct(p: Product, lang: Lang): Product {
  const { el: _el, ...base } = p;
  if (lang === "en") return base;
  const t = greekTexts(p);
  return {
    ...base,
    name: t.name ?? p.name,
    tagline: t.tagline ?? p.tagline,
    description: t.description ?? p.description,
    fiber: t.fiber ?? p.fiber,
    care: t.care ?? p.care,
    ...(p.dimensions ? { dimensions: t.dimensions ?? p.dimensions } : {}),
    colors: p.colors.map((c) => ({ ...c, name: t.colors?.[c.id] ?? c.name })),
    sizes: p.sizes.map((s) => ({ ...s, label: t.sizes?.[s.id] ?? s.label, ...(s.fit ? { fit: t.fits?.[s.id] ?? s.fit } : {}) })),
  };
}
