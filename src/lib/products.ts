/**
 * Product types and pricing helpers, shared by client and server code.
 *
 * The catalogue itself is loaded on the server by lib/catalog.ts. The checkout route
 * re-prices every line from it, so a tampered cart can never change what is charged.
 *
 * All money values are integer cents (EUR).
 */

export type Category = "accessories" | "wearables";

export type ProductKind =
  | "scrunchie"
  | "bookmark"
  | "coaster"
  | "keychain"
  | "ear-warmer"
  | "pouch"
  | "crop-top"
  | "cardigan"
  | "bucket-hat"
  | "shawl";

export interface ColorSwatch {
  id: string;
  name: string;
  hex: string;
}

export interface SizeOption {
  id: string;
  label: string;
  /** Fit guidance shown under the selector, e.g. "Bust 80–86 cm". */
  fit?: string;
  /** Added to the base price for this size (cents). Defaults to 0. */
  priceDeltaCents?: number;
}

export type Availability =
  | { type: "ready-to-ship"; shipsWithinDays: number }
  | { type: "made-to-order"; minDays: number; maxDays: number };

/** A product's texts in another language. Colours, sizes and fits are listed by id. */
export interface ProductTexts {
  name?: string;
  tagline?: string;
  description?: string;
  fiber?: string;
  care?: string[];
  dimensions?: string;
  colors?: Record<string, string>;
  sizes?: Record<string, string>;
  fits?: Record<string, string>;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: Category;
  kind: ProductKind;
  /** Base price in cents (EUR). */
  priceCents: number;
  tagline: string;
  description: string;
  fiber: string;
  care: string[];
  dimensions?: string;
  colors: ColorSwatch[];
  sizes: SizeOption[];
  availability: Availability;
  /** Roughly how long one piece takes to crochet by hand, in hours. Shown to customers. */
  hoursToMake: number;
  /**
   * Ready to ship: units on the shelf.
   * Made to order: how many the maker can take on per order right now.
   */
  stock: number;
  /** Hard per-order cap, applied on top of stock. */
  maxPerOrder: number;
  /** Photo URLs, main photo first. Falls back to an illustrated swatch when empty. */
  images?: string[];
  featured?: boolean;
  /** Greek texts typed in the studio. See greekTexts() in lib/messages.ts. */
  el?: ProductTexts;
  /** Hidden products can't be seen or bought, but past orders can still look them up. */
  hidden?: boolean;
}

export const CURRENCY = "eur";
export const FREE_SHIPPING_THRESHOLD_CENTS = 6000; // €60
export const FLAT_SHIPPING_CENTS = 490; // €4.90
export const MAX_CART_LINES = 20;

// ───────────── Lookups & pricing helpers ─────────────

export function findProduct(catalog: Product[], id: string): Product | undefined {
  return catalog.find((p) => p.id === id);
}

export function getColor(product: Product, colorId: string): ColorSwatch | undefined {
  return product.colors.find((c) => c.id === colorId);
}

export function getSize(product: Product, sizeId: string): SizeOption | undefined {
  return product.sizes.find((s) => s.id === sizeId);
}

export function unitPriceCents(product: Product, size?: SizeOption): number {
  return product.priceCents + (size?.priceDeltaCents ?? 0);
}

/** The highest quantity of a product one order may contain (across all variants). */
export function maxQuantity(product: Product): number {
  return Math.max(0, Math.min(product.stock, product.maxPerOrder));
}

export function lowestPriceCents(product: Product): number {
  return Math.min(...product.sizes.map((s) => unitPriceCents(product, s)));
}

export type StockStatus = "in-stock" | "low" | "sold-out" | "hidden";
/** This many or fewer left counts as low stock in the studio. */
const LOW_STOCK = 3;

export function stockStatus(p: Product): StockStatus {
  if (p.hidden) return "hidden";
  if (p.stock === 0) return "sold-out";
  return p.stock <= LOW_STOCK ? "low" : "in-stock";
}

/** For the studio, which is in English. The shop uses the texts in src/messages. */
export function availabilityLabel(a: Availability): string {
  return a.type === "ready-to-ship"
    ? "Ready to ship"
    : `Made to order (${a.minDays}–${a.maxDays} days)`;
}

/** Stable key for a cart line: one product + colour + size. */
export function lineKey(productId: string, colorId: string, sizeId: string): string {
  return `${productId}:${colorId}:${sizeId}`;
}

/** For the studio and the shop owner's emails, e.g. "about 9 hours". */
export function hoursLabel(hours: number): string {
  if (hours < 1) return "under an hour";
  if (hours === 1) return "about 1 hour";
  return `about ${hours % 1 ? hours.toFixed(1) : hours} hours`;
}
