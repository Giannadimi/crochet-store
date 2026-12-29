import { ProductCard } from "@/components/ProductCard";
import type { Product } from "@/lib/products";
import { toneAt } from "@/lib/tones";

export function ProductGrid({ products }: { products: Product[] }) {
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-8 md:gap-x-5 md:gap-y-12 lg:grid-cols-4">
      {products.map((p, i) => <ProductCard key={p.id} product={p} tone={toneAt(i)} />)}
    </div>
  );
}
