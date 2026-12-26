"use client";

import { useI18n } from "@/components/I18nProvider";
import { fmt } from "@/lib/i18n";
import { maxQuantity, type Product } from "@/lib/products";

export function StockNote({ product }: { product: Product }) {
  const { m } = useI18n();
  if (maxQuantity(product) === 0) return <p className="text-sm font-medium text-accent-dark">{m.product.soldOut}</p>;
  if (product.availability.type === "ready-to-ship" && product.stock <= 5) {
    return <p className="text-sm text-accent-dark">{fmt(m.product.shelfLeft, { n: product.stock })}</p>;
  }
  if (product.availability.type === "made-to-order" && product.stock <= 3) {
    return <p className="text-sm text-accent-dark">{fmt(m.product.slotsLeft, { n: product.stock })}</p>;
  }
  return null;
}
