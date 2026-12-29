import type { Messages } from "@/lib/i18n";
import type { Category, Product } from "@/lib/products";

export const CATEGORIES: Category[] = ["accessories", "wearables"];

/** The pages at /shop/…: the categories, plus made to order, which has pieces from both. */
export const SHOP_PAGES = [...CATEGORIES, "made-to-order"] as const;
export type ShopPageId = (typeof SHOP_PAGES)[number];
export const isShopPage = (id: string): id is ShopPageId => (SHOP_PAGES as readonly string[]).includes(id);

export const shopPath = (page?: ShopPageId) => (page ? `/shop/${page}` : "/shop");

export const navLabel = (m: Pick<Messages, "nav">, page: ShopPageId) => m.nav[page === "made-to-order" ? "madeToOrder" : page];

export const onPage = (products: Product[], page?: ShopPageId) =>
  products.filter((p) => !page || (page === "made-to-order" ? p.availability.type === page : p.category === page));

/** Products under their category, leaving out empty categories. */
export const byCategory = (products: Product[]) =>
  CATEGORIES.map((category) => ({ category, products: onPage(products, category) })).filter((g) => g.products.length > 0);
