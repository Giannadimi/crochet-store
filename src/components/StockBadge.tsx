import { Badge } from "@/components/Badge";
import { stockStatus, type Product } from "@/lib/products";

export function StockBadge({ product: p }: { product: Product }) {
  switch (stockStatus(p)) {
    case "hidden":
      return <Badge>Hidden</Badge>;
    case "sold-out":
      return <Badge tone="red">Sold out</Badge>;
    case "low":
      return <Badge tone="amber">Only {p.stock} left</Badge>;
    default:
      return <Badge tone="green">{p.availability.type === "made-to-order" ? `Can make ${p.stock}` : `${p.stock} in stock`}</Badge>;
  }
}
