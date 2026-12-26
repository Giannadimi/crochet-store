"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Flower } from "@/components/Flower";
import { ProductCard } from "@/components/ProductCard";
import { INSTAGRAM_URL } from "@/lib/brand";
import { formatPrice } from "@/lib/format";
import { lowestPriceCents, type Category, type Product } from "@/lib/products";
import { toneAt } from "@/lib/tones";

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
      <h2 className="title">The goods</h2>
      <div className="-mx-5 mb-8 mt-5 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none] md:mx-0 md:mb-10 md:flex-wrap md:px-0" role="tablist" aria-label="Filter products">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={filter === t.id}
            onClick={() => choose(t.id)}
            className={`shrink-0 rounded-full border-[1.5px] border-ink px-4 py-2 text-sm font-medium transition ${
              filter === t.id ? "bg-ink text-white" : "hover:bg-butter"
            }`}
          >
            {t.label}
            {t.hint(products) && <span className="ml-1.5 font-normal">{t.hint(products)}</span>}
          </button>
        ))}
      </div>
      {filter === "made-to-order" && (
        <p className="mb-8 max-w-2xl">
          These pieces are crocheted just for you after you order, in your chosen size and colour. The making time is
          shown on each piece, and we email you tracking as soon as it ships.
        </p>
      )}
      {visible.length === 0 && <p className="text-ink-soft">Nothing here right now. New pieces are on the way.</p>}
      <div className="grid grid-cols-2 gap-x-3 gap-y-8 md:gap-x-5 md:gap-y-12 lg:grid-cols-4">
        {visible.map((p, i) => (
          <ProductCard key={p.id} product={p} tone={toneAt(i)} />
        ))}
        {visible.length > 0 && <InstagramTile count={visible.length} />}
      </div>
    </div>
  );
}

/** Fills whatever space is left in the last row: rows of two on phones, four on wide screens. */
function InstagramTile({ count }: { count: number }) {
  const small = count % 2 === 1 ? "flex" : "hidden";
  const wide = ["lg:hidden", "lg:flex lg:col-span-3", "lg:flex lg:col-span-2", "lg:flex"][count % 4];
  return (
    <a
      href={INSTAGRAM_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={`${small} ${wide} group relative min-h-56 flex-col justify-end self-stretch overflow-hidden rounded-3xl bg-magenta p-5 text-ink`}
    >
      <Flower outline="#ffa2dc" className="absolute -right-[28%] -top-[22%] w-[120%] max-w-sm text-butter transition-transform duration-1000 motion-safe:group-hover:rotate-[72deg]" />
      <span className="relative title-sm">See what&apos;s on the hook</span>
      <span className="relative mt-2 break-words text-sm font-medium underline underline-offset-4">@jasmine.crochet.gr</span>
    </a>
  );
}
