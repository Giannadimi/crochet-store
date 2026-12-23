"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ProductCard } from "@/components/ProductCard";
import { products, type Category } from "@/lib/products";

type Filter = "all" | Category;

const TABS: { id: Filter; label: string; hint: string }[] = [
  { id: "all", label: "All", hint: "" },
  { id: "accessories", label: "Accessories", hint: "€3–€25" },
  { id: "wearables", label: "Wearables", hint: "€38–€100" },
];

/** Must be rendered inside <Suspense> (it reads search params). */
export function Catalog() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const c = params.get("category");
  const filter: Filter = c === "accessories" || c === "wearables" ? c : "all";

  function choose(f: Filter) {
    const next = new URLSearchParams(params);
    if (f === "all") next.delete("category");
    else next.set("category", f);
    const qs = next.toString();
    router.replace(`${pathname}${qs ? `?${qs}` : ""}#shop`, { scroll: false });
  }

  const visible = filter === "all" ? products : products.filter((p) => p.category === filter);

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
            {t.hint && <span className="ml-1.5 opacity-60">{t.hint}</span>}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
        {visible.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </div>
  );
}
