import "server-only";
import en from "@/messages/en.json";
import type { Product } from "@/lib/products";

/**
 * The starting catalogue. Its texts are in src/messages/en.json and el.json under "products".
 * Products added or edited in the studio are stored separately and override these by id
 * (see lib/catalog.ts), so you don't normally need to touch this file.
 */

const HEX: Record<keyof typeof en.colors, string> = {
  terracotta: "#C2704C",
  sage: "#A3B18A",
  butter: "#EFD48A",
  rose: "#DDA49A",
  strawberry: "#D2554F",
  cream: "#F4ECDD",
  oat: "#E6D7BC",
  plum: "#8A5A78",
  denim: "#6F86A3",
  cocoa: "#7A5843",
  moss: "#6F7A4E",
};

const colors = (...ids: (keyof typeof HEX)[]) => ids.map((id) => ({ id, name: en.colors[id], hex: HEX[id] }));

interface SeedText {
  name: string;
  tagline: string;
  description: string;
  fiber: string;
  care: string[];
  dimensions?: string;
  fits?: Record<string, string>;
}

type Seed = Omit<Product, keyof SeedText | "id" | "sizes"> & {
  id: keyof typeof en.products;
  sizes: { id: string; label?: string; priceDeltaCents?: number }[];
};

function seed({ sizes, ...rest }: Seed): Product {
  const { fits, ...text } = en.products[rest.id] as SeedText;
  return {
    ...rest,
    ...text,
    sizes: sizes.map(({ id, label, priceDeltaCents }) => ({
      id,
      label: label ?? (en.sizes as Record<string, string>)[id],
      ...(fits?.[id] ? { fit: fits[id] } : {}),
      ...(priceDeltaCents ? { priceDeltaCents } : {}),
    })),
  };
}

export const SEED_PRODUCTS: Product[] = [
  seed({
    id: "granny-bookmark",
    slug: "granny-stitch-bookmark",
    category: "accessories",
    kind: "bookmark",
    priceCents: 300,
    colors: colors("terracotta", "sage", "butter", "rose"),
    sizes: [{ id: "one-size" }],
    availability: { type: "ready-to-ship", shipsWithinDays: 2 },
    hoursToMake: 1,
    stock: 40,
    maxPerOrder: 10,
  }),
  seed({
    id: "strawberry-keychain",
    slug: "strawberry-keychain",
    category: "accessories",
    kind: "keychain",
    priceCents: 500,
    colors: colors("strawberry", "butter", "cream"),
    sizes: [{ id: "one-size" }],
    availability: { type: "ready-to-ship", shipsWithinDays: 2 },
    hoursToMake: 1.5,
    stock: 18,
    maxPerOrder: 6,
  }),
  seed({
    id: "cloud-scrunchie",
    slug: "cloud-scrunchie",
    category: "accessories",
    kind: "scrunchie",
    priceCents: 600,
    colors: colors("oat", "rose", "sage", "plum", "butter"),
    sizes: [{ id: "classic" }, { id: "xl", label: "XL", priceDeltaCents: 200 }],
    availability: { type: "ready-to-ship", shipsWithinDays: 2 },
    hoursToMake: 1,
    stock: 25,
    maxPerOrder: 8,
    featured: true,
  }),
  seed({
    id: "sunburst-coasters",
    slug: "sunburst-coaster-set",
    category: "accessories",
    kind: "coaster",
    priceCents: 1400,
    colors: colors("terracotta", "oat", "sage", "denim"),
    sizes: [{ id: "set-of-4" }],
    availability: { type: "ready-to-ship", shipsWithinDays: 3 },
    hoursToMake: 4,
    stock: 10,
    maxPerOrder: 4,
  }),
  seed({
    id: "ribbed-ear-warmer",
    slug: "ribbed-ear-warmer",
    category: "accessories",
    kind: "ear-warmer",
    priceCents: 2200,
    colors: colors("oat", "cocoa", "terracotta", "moss"),
    sizes: [{ id: "s-m", label: "S/M" }, { id: "m-l", label: "M/L" }],
    availability: { type: "made-to-order", minDays: 5, maxDays: 7 },
    hoursToMake: 4,
    stock: 6,
    maxPerOrder: 3,
  }),
  seed({
    id: "granny-pouch",
    slug: "granny-square-pouch",
    category: "accessories",
    kind: "pouch",
    priceCents: 1900,
    colors: colors("butter", "sage", "rose", "denim"),
    sizes: [{ id: "small" }, { id: "large", priceDeltaCents: 600 }],
    availability: { type: "made-to-order", minDays: 4, maxDays: 6 },
    hoursToMake: 5,
    stock: 8,
    maxPerOrder: 3,
    featured: true,
  }),
  seed({
    id: "sunday-bucket-hat",
    slug: "sunday-bucket-hat",
    category: "wearables",
    kind: "bucket-hat",
    priceCents: 3800,
    colors: colors("oat", "butter", "sage", "cocoa"),
    sizes: [{ id: "s-m", label: "S/M" }, { id: "m-l", label: "M/L" }],
    availability: { type: "ready-to-ship", shipsWithinDays: 2 },
    hoursToMake: 7,
    stock: 7,
    maxPerOrder: 2,
    featured: true,
  }),
  seed({
    id: "seashell-crop-top",
    slug: "seashell-crop-top",
    category: "wearables",
    kind: "crop-top",
    priceCents: 4800,
    colors: colors("cream", "butter", "terracotta", "sage"),
    sizes: [{ id: "xs", label: "XS" }, { id: "s", label: "S" }, { id: "m", label: "M" }, { id: "l", label: "L" }, { id: "xl", label: "XL", priceDeltaCents: 600 }],
    availability: { type: "made-to-order", minDays: 10, maxDays: 14 },
    hoursToMake: 10,
    stock: 4,
    maxPerOrder: 2,
    featured: true,
  }),
  seed({
    id: "fringe-shawl",
    slug: "fringe-triangle-shawl",
    category: "wearables",
    kind: "shawl",
    priceCents: 6400,
    colors: colors("rose", "oat", "plum"),
    sizes: [{ id: "one-size" }],
    availability: { type: "ready-to-ship", shipsWithinDays: 3 },
    hoursToMake: 12,
    stock: 3,
    maxPerOrder: 1,
  }),
  seed({
    id: "meadow-cardigan",
    slug: "meadow-granny-cardigan",
    category: "wearables",
    kind: "cardigan",
    priceCents: 9200,
    colors: colors("sage", "butter", "terracotta"),
    sizes: [{ id: "s", label: "S" }, { id: "m", label: "M" }, { id: "l", label: "L" }, { id: "xl", label: "XL", priceDeltaCents: 800 }],
    availability: { type: "made-to-order", minDays: 18, maxDays: 24 },
    hoursToMake: 28,
    stock: 2,
    maxPerOrder: 1,
    featured: true,
  }),
  seed({
    id: "oatmeal-chunky-cardigan",
    slug: "oatmeal-chunky-cardigan",
    category: "wearables",
    kind: "cardigan",
    priceCents: 10000,
    colors: colors("oat", "cocoa", "moss"),
    sizes: [{ id: "s-m", label: "S/M" }, { id: "l-xl", label: "L/XL" }],
    availability: { type: "made-to-order", minDays: 21, maxDays: 28 },
    hoursToMake: 22,
    stock: 2,
    maxPerOrder: 1,
  }),
];
