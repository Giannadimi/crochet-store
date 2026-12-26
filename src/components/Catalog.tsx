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
      <h2 className="font-display text-6xl leading-[0.9] md:text-8xl">The goods</h2>
      <div className="-mx-4 mb-8 mt-8 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:mb-12 md:flex-wrap md:px-0" role="tablist" aria-label="Filter products">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={filter === t.id}
            onClick={() => choose(t.id)}
            className={`shrink-0 rounded-full border-2 border-ink px-5 py-2.5 font-semibold transition ${
              filter === t.id ? "bg-ink text-white" : "hover:bg-butter"
            }`}
          >
            {t.label}
            {t.hint(products) && <span className="ml-1.5 font-normal">{t.hint(products)}</span>}
          </button>
        ))}
      </div>
      {filter === "made-to-order" && (
        <p className="mb-10 max-w-2xl text-lg">
          These pieces are crocheted just for you after you order, in your chosen size and colour. The making time is
          shown on each piece, and we email you tracking as soon as it ships.
        </p>
      )}
      {visible.length === 0 && <p className="text-ink-soft">Nothing here right now. New pieces are on the way.</p>}
      <div className="grid grid-cols-2 gap-x-3 gap-y-10 md:gap-x-6 md:gap-y-14 lg:grid-cols-3">
        {visible.map((p, i) => (
          <ProductCard key={p.id} product={p} tone={toneAt(i)} />
        ))}
        {visible.length > 0 && <InstagramTile count={visible.length} />}
      </div>
    </div>
  );
}

/** Fills whatever space is left in the last row: rows of two on phones, three on wide screens. */
function InstagramTile({ count }: { count: number }) {
  const small = count % 2 === 1 ? "flex" : "hidden";
  const wide = ["lg:hidden", "lg:flex lg:col-span-2", "lg:flex"][count % 3];
  return (
    <a
      href={INSTAGRAM_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={`${small} ${wide} group relative min-h-56 flex-col justify-end self-stretch overflow-hidden rounded-[1.75rem] bg-magenta p-5 text-ink md:rounded-[2.5rem] md:p-8`}
    >
      <Flower outline="#ffa2dc" className="absolute -right-[28%] -top-[22%] w-[120%] max-w-xl text-butter transition-transform duration-1000 motion-safe:group-hover:rotate-[72deg]" />
      <span className="relative font-display text-3xl leading-none md:text-5xl">See what&apos;s on the hook</span>
      <span className="relative mt-3 break-words text-sm font-semibold underline underline-offset-4 md:text-lg">@jasmine.crochet.gr</span>
    </a>
  );
}
