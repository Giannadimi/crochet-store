import { availabilityLabel, maxQuantity, type Product } from "@/lib/products";

export function AvailabilityBadge({ product, className = "" }: { product: Product; className?: string }) {
  const ready = product.availability.type === "ready-to-ship";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium uppercase tracking-wider ${
        ready ? "bg-green/10 text-green-dark" : "bg-lavender/15 text-accent-dark"
      } ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${ready ? "bg-green" : "bg-accent"}`} aria-hidden />
      {availabilityLabel(product.availability)}
    </span>
  );
}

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
