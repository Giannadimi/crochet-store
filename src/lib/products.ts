/**
 * Product catalog — the single source of truth for prices and stock.
 *
 * This module is imported by both client and server code. The client uses it
 * for display; the checkout route uses it to re-price every line on the server
 * so a tampered cart can never change what the customer is charged.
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
  /** Optional real photo in /public. Falls back to an illustrated swatch. */
  image?: string;
  featured?: boolean;
}

export const CURRENCY = "eur";
export const FREE_SHIPPING_THRESHOLD_CENTS = 6000; // €60
export const FLAT_SHIPPING_CENTS = 490; // €4.90
export const MAX_CART_LINES = 20;

const C = {
  oat: { id: "oat", name: "Oat", hex: "#E6D7BC" },
  cream: { id: "cream", name: "Cream", hex: "#F4ECDD" },
  terracotta: { id: "terracotta", name: "Terracotta", hex: "#C2704C" },
  sage: { id: "sage", name: "Sage", hex: "#A3B18A" },
  butter: { id: "butter", name: "Butter", hex: "#EFD48A" },
  rose: { id: "rose", name: "Dusty Rose", hex: "#DDA49A" },
  denim: { id: "denim", name: "Denim", hex: "#6F86A3" },
  cocoa: { id: "cocoa", name: "Cocoa", hex: "#7A5843" },
  plum: { id: "plum", name: "Plum", hex: "#8A5A78" },
  moss: { id: "moss", name: "Moss", hex: "#6F7A4E" },
  strawberry: { id: "strawberry", name: "Strawberry", hex: "#D2554F" },
} satisfies Record<string, ColorSwatch>;

const ONE_SIZE: SizeOption[] = [{ id: "one-size", label: "One size" }];

const COTTON_CARE = [
  "Hand wash cold with a mild detergent",
  "Do not wring — press out water in a towel",
  "Dry flat in shape, away from direct sun",
];

const WOOL_CARE = [
  "Hand wash in lukewarm water with wool wash",
  "Never tumble dry — it will felt",
  "Dry flat on a towel and reshape while damp",
];

export const products: Product[] = [
  // ───────────── Accessories (€3–€25) ─────────────
  {
    id: "granny-bookmark",
    slug: "granny-stitch-bookmark",
    name: "Granny Stitch Bookmark",
    category: "accessories",
    kind: "bookmark",
    priceCents: 300,
    tagline: "A tiny tassel for the book on your nightstand.",
    description:
      "Worked in tight granny clusters so it lies flat between pages, finished with a hand-wrapped tassel. A sweet add-on or stocking filler.",
    fiber: "100% mercerised cotton (4 ply)",
    care: COTTON_CARE,
    dimensions: "4 × 18 cm, plus 5 cm tassel",
    colors: [C.terracotta, C.sage, C.butter, C.rose],
    sizes: ONE_SIZE,
    availability: { type: "ready-to-ship", shipsWithinDays: 2 },
    hoursToMake: 1,
    stock: 40,
    maxPerOrder: 10,
  },
  {
    id: "strawberry-keychain",
    slug: "strawberry-keychain",
    name: "Strawberry Keychain",
    category: "accessories",
    kind: "keychain",
    priceCents: 500,
    tagline: "Amigurumi berry on a brass ring.",
    description:
      "A plump little strawberry with embroidered seeds and a leafy cap, lightly stuffed and fixed to a solid brass key ring.",
    fiber: "100% cotton, polyester fiberfill, brass ring",
    care: ["Spot clean with a damp cloth", "Air dry"],
    dimensions: "5 cm tall",
    colors: [C.strawberry, C.butter, C.cream],
    sizes: ONE_SIZE,
    availability: { type: "ready-to-ship", shipsWithinDays: 2 },
    hoursToMake: 1.5,
    stock: 18,
    maxPerOrder: 6,
  },
  {
    id: "cloud-scrunchie",
    slug: "cloud-scrunchie",
    name: "Cloud Scrunchie",
    category: "accessories",
    kind: "scrunchie",
    priceCents: 600,
    tagline: "Ruffled, snag-free hold for every hair type.",
    description:
      "Dense ruffles crocheted over a covered elastic so it grips without pulling. The XL size is extra voluminous for thick hair or a statement bun.",
    fiber: "Cotton–bamboo blend (soft sheen)",
    care: COTTON_CARE,
    colors: [C.oat, C.rose, C.sage, C.plum, C.butter],
    sizes: [
      { id: "classic", label: "Classic", fit: "Fits most ponytails" },
      { id: "xl", label: "XL", fit: "Extra volume", priceDeltaCents: 200 },
    ],
    availability: { type: "ready-to-ship", shipsWithinDays: 2 },
    hoursToMake: 1,
    stock: 25,
    maxPerOrder: 8,
    featured: true,
  },
  {
    id: "sunburst-coasters",
    slug: "sunburst-coaster-set",
    name: "Sunburst Coaster Set",
    category: "accessories",
    kind: "coaster",
    priceCents: 1400,
    tagline: "Four mandala coasters for slow mornings.",
    description:
      "Concentric sunburst rounds, blocked flat and stiff enough to stay put under a mug. Sold as a set of four in one colour.",
    fiber: "100% recycled cotton",
    care: COTTON_CARE,
    dimensions: "11 cm diameter each",
    colors: [C.terracotta, C.oat, C.sage, C.denim],
    sizes: [{ id: "set-of-4", label: "Set of 4" }],
    availability: { type: "ready-to-ship", shipsWithinDays: 3 },
    hoursToMake: 4,
    stock: 10,
    maxPerOrder: 4,
  },
  {
    id: "ribbed-ear-warmer",
    slug: "ribbed-ear-warmer",
    name: "Ribbed Ear Warmer",
    category: "accessories",
    kind: "ear-warmer",
    priceCents: 2200,
    tagline: "Front-twist headband in squishy merino.",
    description:
      "Worked in back-loop ribbing for stretch, with a twisted front detail. Covers the ears without flattening your hair.",
    fiber: "100% extra-fine merino wool",
    care: WOOL_CARE,
    colors: [C.oat, C.cocoa, C.terracotta, C.moss],
    sizes: [
      { id: "s-m", label: "S/M", fit: "Head 52–55 cm" },
      { id: "m-l", label: "M/L", fit: "Head 56–59 cm" },
    ],
    availability: { type: "made-to-order", minDays: 5, maxDays: 7 },
    hoursToMake: 4,
    stock: 6,
    maxPerOrder: 3,
  },
  {
    id: "granny-pouch",
    slug: "granny-square-pouch",
    name: "Granny Square Pouch",
    category: "accessories",
    kind: "pouch",
    priceCents: 1900,
    tagline: "Patchwork zip pouch, fully lined.",
    description:
      "Nine granny squares joined by hand, lined in linen and closed with a YKK zip. Small fits cards and lip balm; large holds a phone and keys.",
    fiber: "Cotton yarn, linen lining, metal zip",
    care: ["Spot clean or hand wash cold", "Dry flat"],
    colors: [C.butter, C.sage, C.rose, C.denim],
    sizes: [
      { id: "small", label: "Small", fit: "12 × 12 cm" },
      { id: "large", label: "Large", fit: "18 × 18 cm", priceDeltaCents: 600 },
    ],
    availability: { type: "made-to-order", minDays: 4, maxDays: 6 },
    hoursToMake: 5,
    stock: 8,
    maxPerOrder: 3,
    featured: true,
  },

  // ───────────── Wearables (€35–€100) ─────────────
  {
    id: "sunday-bucket-hat",
    slug: "sunday-bucket-hat",
    name: "Sunday Bucket Hat",
    category: "wearables",
    kind: "bucket-hat",
    priceCents: 3800,
    tagline: "Structured brim, breezy cotton crown.",
    description:
      "Worked top-down in tight single crochet with a slightly wired-feel brim that holds its shape. Packs flat for travel.",
    fiber: "100% organic cotton (DK)",
    care: COTTON_CARE,
    colors: [C.oat, C.butter, C.sage, C.cocoa],
    sizes: [
      { id: "s-m", label: "S/M", fit: "Head 54–56 cm" },
      { id: "m-l", label: "M/L", fit: "Head 57–59 cm" },
    ],
    availability: { type: "ready-to-ship", shipsWithinDays: 2 },
    hoursToMake: 7,
    stock: 7,
    maxPerOrder: 2,
    featured: true,
  },
  {
    id: "seashell-crop-top",
    slug: "seashell-crop-top",
    name: "Seashell Crop Top",
    category: "wearables",
    kind: "crop-top",
    priceCents: 4800,
    tagline: "Shell-stitch top with tie-back straps.",
    description:
      "An open shell stitch that reads lacy but covers well. Adjustable tie-back straps and a cropped hem that sits at the natural waist. Made to your size once ordered.",
    fiber: "Cotton–linen blend",
    care: COTTON_CARE,
    colors: [C.cream, C.butter, C.terracotta, C.sage],
    sizes: [
      { id: "xs", label: "XS", fit: "Bust 76–80 cm" },
      { id: "s", label: "S", fit: "Bust 81–86 cm" },
      { id: "m", label: "M", fit: "Bust 87–92 cm" },
      { id: "l", label: "L", fit: "Bust 93–100 cm" },
      { id: "xl", label: "XL", fit: "Bust 101–108 cm", priceDeltaCents: 600 },
    ],
    availability: { type: "made-to-order", minDays: 10, maxDays: 14 },
    hoursToMake: 10,
    stock: 4,
    maxPerOrder: 2,
    featured: true,
  },
  {
    id: "fringe-shawl",
    slug: "fringe-triangle-shawl",
    name: "Fringe Triangle Shawl",
    category: "wearables",
    kind: "shawl",
    priceCents: 6400,
    tagline: "Airy mohair-blend wrap with long fringe.",
    description:
      "A generous triangle in a featherlight mohair blend, edged with hand-knotted fringe. Wear it as a wrap, a scarf or over a summer dress.",
    fiber: "Kid mohair & silk blend",
    care: WOOL_CARE,
    dimensions: "170 × 80 cm, plus 12 cm fringe",
    colors: [C.rose, C.oat, C.plum],
    sizes: ONE_SIZE,
    availability: { type: "ready-to-ship", shipsWithinDays: 3 },
    hoursToMake: 12,
    stock: 3,
    maxPerOrder: 1,
  },
  {
    id: "meadow-cardigan",
    slug: "meadow-granny-cardigan",
    name: "Meadow Granny Cardigan",
    category: "wearables",
    kind: "cardigan",
    priceCents: 9200,
    tagline: "Patchwork cardigan in a field of colour.",
    description:
      "Over sixty granny squares joined into a relaxed, drop-shoulder cardigan with wooden buttons. Each one is unique — square placement varies.",
    fiber: "Wool–cotton blend (worsted)",
    care: WOOL_CARE,
    colors: [C.sage, C.butter, C.terracotta],
    sizes: [
      { id: "s", label: "S", fit: "Bust up to 92 cm, relaxed fit" },
      { id: "m", label: "M", fit: "Bust up to 100 cm, relaxed fit" },
      { id: "l", label: "L", fit: "Bust up to 108 cm, relaxed fit" },
      { id: "xl", label: "XL", fit: "Bust up to 116 cm, relaxed fit", priceDeltaCents: 800 },
    ],
    availability: { type: "made-to-order", minDays: 18, maxDays: 24 },
    hoursToMake: 28,
    stock: 2,
    maxPerOrder: 1,
    featured: true,
  },
  {
    id: "oatmeal-chunky-cardigan",
    slug: "oatmeal-chunky-cardigan",
    name: "Oatmeal Chunky Cardigan",
    category: "wearables",
    kind: "cardigan",
    priceCents: 10000,
    tagline: "Our heaviest, coziest piece.",
    description:
      "Textured moss stitch in a chunky wool, with deep patch pockets and a shawl collar. Built for cold mornings and long walks.",
    fiber: "Chunky British wool",
    care: WOOL_CARE,
    colors: [C.oat, C.cocoa, C.moss],
    sizes: [
      { id: "s-m", label: "S/M", fit: "Bust up to 96 cm, oversized" },
      { id: "l-xl", label: "L/XL", fit: "Bust up to 112 cm, oversized" },
    ],
    availability: { type: "made-to-order", minDays: 21, maxDays: 28 },
    hoursToMake: 22,
    stock: 2,
    maxPerOrder: 1,
  },
];

// ───────────── Lookups & pricing helpers ─────────────

const byId = new Map(products.map((p) => [p.id, p]));
const bySlug = new Map(products.map((p) => [p.slug, p]));

export function getProductById(id: string): Product | undefined {
  return byId.get(id);
}

export function getProductBySlug(slug: string): Product | undefined {
  return bySlug.get(slug);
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

export function availabilityLabel(a: Availability): string {
  return a.type === "ready-to-ship"
    ? "Ready to ship"
    : `Made to order (${a.minDays}–${a.maxDays} days)`;
}

/** Stable key for a cart line: one product + colour + size. */
export function lineKey(productId: string, colorId: string, sizeId: string): string {
  return `${productId}:${colorId}:${sizeId}`;
}

/** Customer-facing wording for the making time, e.g. "about 9 hours". */
export function hoursLabel(hours: number): string {
  if (hours < 1) return "under an hour";
  if (hours === 1) return "about 1 hour";
  return `about ${hours % 1 ? hours.toFixed(1) : hours} hours`;
}
