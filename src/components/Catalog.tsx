"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ProductCard } from "@/components/ProductCard";
import { formatPrice } from "@/lib/format";
import { lowestPriceCents, type Category, type Product } from "@/lib/products";

/** Categories, plus "made-to-order", which filters on availability across both categories. */
type Filter = "all" | Category | "made-to-order";

const isMadeToOrder = (p: Product) => p.availability.type === "made-to-order";

/** Lead-time range across made-to-order pieces, e.g. "4–28 days", so the hint stays accurate. */
function leadTimeHint(products: Product[]) {
  const mto = products.map((p) => p.availability).filter((a) => a.type === "made-to-order");
  if (mto.length === 0) return "";
  return `${Math.min(...mto.map((a) => a.minDays))}–${Math.max(...mto.map((a) => a.maxDays))} days`;
}

/** Price range of a category in whole euros, e.g. "€3–€25", so the hint follows the catalogue. */
function priceHint(products: Product[], category: Category) {
  const prices = products.filter((p) => p.category === category).map(lowestPriceCents);
  if (prices.length === 0) return "";
  const euros = (cents: number) => formatPrice(cents).replace(/\.00$/, "");
  const [min, max] = [euros(Math.min(...prices)), euros(Math.max(...prices))];
  return min === max ? min : `${min}–${max}`;
}

const TABS: { id: Filter; label: string; hint: (products: Product[]) => string }[] = [
  { id: "all", label: "All", hint: () => "" },
  { id: "accessories", label: "Accessories", hint: (p) => priceHint(p, "accessories") },
  { id: "wearables", label: "Wearables", hint: (p) => priceHint(p, "wearables") },
  { id: "made-to-order", label: "Made to order", hint: leadTimeHint },
];

const FILTER_IDS = new Set<string>(TABS.map((t) => t.id));

function matches(p: Product, f: Filter) {
  if (f === "all") return true;
  if (f === "made-to-order") return isMadeToOrder(p);
  return p.category === f;
}

/** Must be rendered inside <Suspense> (it reads search params). */
export function Catalog({ products }: { products: Product[] }) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const c = params.get("category");
  const filter: Filter = c && FILTER_IDS.has(c) ? (c as Filter) : "all";

  function choose(f: Filter) {
    const next = new URLSearchParams(params);
    if (f === "all") next.delete("category");
    else next.set("category", f);
    const qs = next.toString();
    router.replace(`${pathname}${qs ? `?${qs}` : ""}#shop`, { scroll: false });
  }

  const visible = products.filter((p) => matches(p, filter));

  return (
    <div>
      <div className="mb-8 flex flex-wrap gap-2" role="tablist" aria-label="Filter products">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={filter === t.id}
            onClick={() => choose(t.id)}
            className={`rounded-full border px-4 py-2 text-sm transition ${
              filter === t.id ? "border-ink bg-ink text-linen" : "border-oat-dark hover:bg-oat/50"
            }`}
          >
            {t.label}
            {t.hint(products) && <span className="ml-1.5 opacity-60">{t.hint(products)}</span>}
          </button>
        ))}
      </div>
      {filter === "made-to-order" && (
        <p className="-mt-4 mb-8 max-w-2xl text-sm text-ink-soft">
          These pieces are crocheted just for you after you order, in your chosen size and colour. The making time is
          shown on each piece, and we email you tracking as soon as it ships.
        </p>
      )}
      {visible.length === 0 && <p className="text-ink-soft">Nothing here right now. New pieces are on the way.</p>}
      <div className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
        {visible.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </div>
  );
}
