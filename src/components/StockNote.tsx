import { maxQuantity, type Product } from "@/lib/products";

export function StockNote({ product }: { product: Product }) {
  const max = maxQuantity(product);
  if (max === 0) return <p className="text-sm font-medium text-accent-dark">Sold out</p>;
  if (product.availability.type === "ready-to-ship" && product.stock <= 5) {
    return <p className="text-sm text-accent-dark">Only {product.stock} left on the shelf</p>;
  }
  if (product.availability.type === "made-to-order" && product.stock <= 3) {
    return <p className="text-sm text-accent-dark">{product.stock} maker slots left this month</p>;
  }
  return null;
}
