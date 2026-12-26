import type { Category, Product, ProductKind, ProductTexts } from "@/lib/products";

/**
 * The studio's product form: what it holds, and how it becomes a Product.
 * Numbers stay as typed text until the server checks them.
 */
export interface ProductDraft {
  name: string;
  category: Category;
  kind: ProductKind;
  price: string;
  tagline: string;
  description: string;
  fiber: string;
  /** One instruction per line. */
  care: string;
  dimensions: string;
  /** `id` is empty for rows that haven't been saved yet. */
  colors: { id: string; name: string; nameEl: string; hex: string }[];
  /** No rows means "one size". */
  sizes: { id: string; label: string; fit: string; fitEl: string; extra: string }[];
  availability: "ready-to-ship" | "made-to-order";
  shipsWithinDays: string;
  minDays: string;
  maxDays: string;
  hoursToMake: string;
  stock: string;
  maxPerOrder: string;
  images: string[];
  hidden: boolean;
  /** Greek texts. Anything left empty shows in English on the Greek shop. */
  nameEl: string;
  taglineEl: string;
  descriptionEl: string;
  fiberEl: string;
  careEl: string;
  dimensionsEl: string;
}

export const MAX_PHOTOS = 8;

export const KINDS: Record<ProductKind, string> = {
  scrunchie: "Scrunchie",
  bookmark: "Bookmark",
  coaster: "Coaster",
  keychain: "Keychain",
  "ear-warmer": "Ear warmer",
  pouch: "Pouch",
  "crop-top": "Crop top",
  cardigan: "Cardigan",
  "bucket-hat": "Bucket hat",
  shawl: "Shawl",
};

const euros = (cents: number) => (cents / 100).toFixed(2);

/** Pass a product whose `el` is complete (see greekTexts), so the Greek boxes start filled in. */
export function toDraft(p?: Product): ProductDraft {
  const a = p?.availability;
  return {
    name: p?.name ?? "",
    category: p?.category ?? "accessories",
    kind: p?.kind ?? "scrunchie",
    price: p ? euros(p.priceCents) : "",
    tagline: p?.tagline ?? "",
    description: p?.description ?? "",
    fiber: p?.fiber ?? "",
    care: p?.care.join("\n") ?? "",
    dimensions: p?.dimensions ?? "",
    colors: p?.colors.map((c) => ({ ...c, nameEl: p.el?.colors?.[c.id] ?? "", hex: c.hex.toLowerCase() })) ?? [{ id: "", name: "", nameEl: "", hex: "#936fff" }],
    sizes: (p?.sizes ?? [])
      .filter((s) => s.id !== "one-size")
      .map((s) => ({ id: s.id, label: s.label, fit: s.fit ?? "", fitEl: p?.el?.fits?.[s.id] ?? "", extra: s.priceDeltaCents ? euros(s.priceDeltaCents) : "" })),
    availability: a?.type ?? "ready-to-ship",
    shipsWithinDays: a?.type === "ready-to-ship" ? String(a.shipsWithinDays) : "2",
    minDays: a?.type === "made-to-order" ? String(a.minDays) : "7",
    maxDays: a?.type === "made-to-order" ? String(a.maxDays) : "14",
    hoursToMake: p ? String(p.hoursToMake) : "",
    stock: p ? String(p.stock) : "1",
    maxPerOrder: p ? String(p.maxPerOrder) : "5",
    images: p?.images ?? [],
    hidden: p?.hidden ?? false,
    nameEl: p?.el?.name ?? "",
    taglineEl: p?.el?.tagline ?? "",
    descriptionEl: p?.el?.description ?? "",
    fiberEl: p?.el?.fiber ?? "",
    careEl: p?.el?.care?.join("\n") ?? "",
    dimensionsEl: p?.el?.dimensions ?? "",
  };
}

/** A problem to show next to the form, in plain words. */
export class DraftError extends Error {}

const GREEK: Record<string, string> = {
  α: "a", β: "v", γ: "g", δ: "d", ε: "e", ζ: "z", η: "i", θ: "th", ι: "i", κ: "k", λ: "l", μ: "m",
  ν: "n", ξ: "x", ο: "o", π: "p", ρ: "r", σ: "s", ς: "s", τ: "t", υ: "y", φ: "f", χ: "ch", ψ: "ps", ω: "o",
};

/** Web-address-safe version of a name. Greek is written in Latin letters: "Σάλι" → "sali". */
export function slugify(text: string, fallback: string): string {
  const slug = text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[α-ω]/g, (c) => GREEK[c] ?? c)
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 60)
    .replace(/^-+|-+$/g, "");
  return slug || fallback;
}

export function uniqueId(base: string, taken: Set<string>): string {
  let id = base;
  for (let n = 2; taken.has(id); n++) id = `${base}-${n}`;
  taken.add(id);
  return id;
}

/**
 * Check a submitted form and build the product. The input is untrusted JSON.
 * Ids and the web address never change once saved, so baskets, orders and shared links keep working.
 */
export function parseDraft(
  input: unknown,
  { existing, taken, isOwnPhoto }: { existing?: Product; taken: Set<string>; isOwnPhoto: (url: string) => boolean },
): Product {
  const d = (typeof input === "object" && input ? input : {}) as Record<string, unknown>;
  const list = (v: unknown) => (Array.isArray(v) ? v : []) as Record<string, unknown>[];

  const text = (v: unknown, label: string, max: number, required = false) => {
    const s = typeof v === "string" ? v.replace(/\r\n/g, "\n").trim() : "";
    if (required && !s) throw new DraftError(`Please fill in: ${label}.`);
    if (s.length > max) throw new DraftError(`${label} is too long (${max} characters at most).`);
    return s;
  };
  const number = (v: unknown, label: string, min: number, max: number, decimals: number) => {
    // Accept "12,50" as well as "12.50".
    const s = String(v ?? "").trim().replace(",", ".");
    const n = Number(s);
    if (!/^\d+(\.\d+)?$/.test(s) || n < min || n > max || (s.split(".")[1]?.length ?? 0) > decimals) {
      throw new DraftError(`${label} must be a ${decimals ? "number" : "whole number"} from ${min} to ${max}.`);
    }
    return n;
  };
  const cents = (v: unknown, label: string, min: number) => Math.round(number(v, label, min, 10000, 2) * 100);

  const name = text(d.name, "Name", 80, true);
  if (d.category !== "accessories" && d.category !== "wearables") throw new DraftError("Please choose a category.");
  if (typeof d.kind !== "string" || !Object.hasOwn(KINDS, d.kind)) throw new DraftError("Please choose a type.");

  // Saved rows keep their id. New rows get one that this product isn't already using, so they
  // can't be mistaken for another colour or size in baskets and past orders.
  const rowIds = (known: { id: string }[] = [], reserved: string[] = []) => {
    const unclaimed = new Set(known.map((k) => k.id));
    const used = new Set([...unclaimed, ...reserved]);
    return (id: unknown, label: string) =>
      unclaimed.delete(id as string) ? (id as string) : uniqueId(slugify(label, "option"), used);
  };

  const colorRows = list(d.colors);
  if (colorRows.length === 0) throw new DraftError("Add at least one colour.");
  if (colorRows.length > 30) throw new DraftError("That's too many colours (30 at most).");
  const colorId = rowIds(existing?.colors);
  const colors = colorRows.map((c) => {
    const label = text(c.name, "Colour name", 40, true);
    if (typeof c.hex !== "string" || !/^#[0-9a-f]{6}$/i.test(c.hex)) throw new DraftError(`Pick a colour for ${label}.`);
    return { id: colorId(c.id, label), name: label, hex: c.hex };
  });

  const sizeRows = list(d.sizes);
  if (sizeRows.length > 20) throw new DraftError("That's too many sizes (20 at most).");
  const sizeId = rowIds(existing?.sizes, ["one-size"]);
  const sizes = sizeRows.length
    ? sizeRows.map((s) => {
        const label = text(s.label, "Size name", 30, true);
        const fit = text(s.fit, "Size fit", 80);
        const extra = String(s.extra ?? "").trim() ? cents(s.extra, `Extra price for ${label}`, 0) : 0;
        return {
          id: sizeId(s.id, label),
          label,
          ...(fit ? { fit } : {}),
          ...(extra ? { priceDeltaCents: extra } : {}),
        };
      })
    : [{ id: "one-size", label: "One size" }];

  let availability: Product["availability"];
  if (d.availability === "made-to-order") {
    const minDays = number(d.minDays, "Making time (from)", 1, 365, 0);
    const maxDays = number(d.maxDays, "Making time (to)", 1, 365, 0);
    if (maxDays < minDays) throw new DraftError("Making time: the second number must be the larger one.");
    availability = { type: "made-to-order", minDays, maxDays };
  } else if (d.availability === "ready-to-ship") {
    availability = { type: "ready-to-ship", shipsWithinDays: number(d.shipsWithinDays, "Ships within (days)", 1, 60, 0) };
  } else throw new DraftError("Please choose ready to ship or made to order.");

  const images = [...new Set(Array.isArray(d.images) ? (d.images as unknown[]) : [])];
  if (images.length > MAX_PHOTOS) throw new DraftError(`Up to ${MAX_PHOTOS} photos per product.`);
  if (!images.every((u): u is string => typeof u === "string" && (isOwnPhoto(u) || !!existing?.images?.includes(u)))) {
    throw new DraftError("One of the photos isn't valid. Remove it and upload it again.");
  }

  const lines = (v: unknown, label: string) => [...new Set(text(v, label, 1500).split("\n").map((l) => l.trim()).filter(Boolean))];
  const greek = (rows: { id: string }[], typed: Record<string, unknown>[], key: string, label: string, max: number) =>
    Object.fromEntries(rows.flatMap((r, i) => { const s = text(typed[i]?.[key], label, max); return s ? [[r.id, s]] : []; }));
  const el: ProductTexts = {
    name: text(d.nameEl, "Greek name", 80),
    tagline: text(d.taglineEl, "Greek short line", 120),
    description: text(d.descriptionEl, "Greek description", 3000),
    fiber: text(d.fiberEl, "Greek yarn", 160),
    care: lines(d.careEl, "Greek care"),
    dimensions: text(d.dimensionsEl, "Greek measurements", 120),
    colors: greek(colors, colorRows, "nameEl", "Greek colour name", 40),
    fits: greek(sizes, sizeRows, "fitEl", "Greek size fit", 80),
  };
  const dimensions = text(d.dimensions, "Measurements", 120);
  const id = existing?.id ?? uniqueId(slugify(name, "product"), taken);
  return {
    id,
    slug: existing?.slug ?? id,
    name,
    category: d.category,
    kind: d.kind as ProductKind,
    priceCents: cents(d.price, "Price (€)", 0.5), // Stripe's minimum charge is €0.50
    tagline: text(d.tagline, "Short line", 120),
    description: text(d.description, "Description", 3000, true),
    fiber: text(d.fiber, "Yarn", 160),
    care: lines(d.care, "Care"),
    ...(dimensions ? { dimensions } : {}),
    colors,
    sizes,
    availability,
    hoursToMake: number(d.hoursToMake, "Hours to make", 0.1, 1000, 1),
    stock: number(d.stock, "Stock", 0, 9999, 0),
    maxPerOrder: number(d.maxPerOrder, "Most per order", 1, 999, 0),
    ...(images.length ? { images } : {}),
    ...(existing?.featured ? { featured: true } : {}),
    hidden: d.hidden === true,
    el,
  };
}
